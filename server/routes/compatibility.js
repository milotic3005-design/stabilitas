const express = require('express');
const { body, query, validationResult } = require('express-validator');
const db = require('../db/connection');

const router = express.Router();

const GRADE_LABELS = {
  A: 'Compatible',
  B: 'Conditional',
  C: 'Incompatible',
  UNKNOWN: 'No Data',
};

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

function toMgPerMl(value, unit) {
  if (unit === 'mcg/mL') return value / 1000;
  return value;
}

function inRange(value, min, max) {
  if (value == null) return true;
  if (min == null && max == null) return true;
  if (min != null && value < Number(min)) return false;
  if (max != null && value > Number(max)) return false;
  return true;
}

function normalizePair(a, b) {
  return a.drugId <= b.drugId ? { first: a, second: b, swapped: false } : { first: b, second: a, swapped: true };
}

// ============================================================
// POST /api/compatibility/check
// ============================================================
router.post(
  '/check',
  body('drugs').isArray({ min: 2, max: 10 }),
  body('drugs.*.drugId').isInt({ min: 1 }),
  body('drugs.*.concentration').isFloat({ min: 0 }),
  body('drugs.*.diluent').isString().isLength({ min: 1, max: 100 }),
  body('drugs.*.unit').isIn(['mg/mL', 'mcg/mL']),
  body('temperature').optional().isFloat({ min: -20, max: 60 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const { drugs } = req.body;
      const ids = [...new Set(drugs.map((d) => d.drugId))];

      const drugLookup = await db.query(
        `SELECT id, name, default_concentration_mg_ml, ph_min, ph_max, is_vesicant
           FROM drugs WHERE id = ANY($1::int[])`,
        [ids]
      );
      const byId = new Map(drugLookup.rows.map((r) => [r.id, r]));
      const missing = ids.filter((id) => !byId.has(id));
      if (missing.length > 0) {
        return res.status(400).json({ error: 'One or more drugs not found', missing });
      }

      const pairs = [];
      for (let i = 0; i < drugs.length; i++) {
        for (let j = i + 1; j < drugs.length; j++) {
          pairs.push([drugs[i], drugs[j]]);
        }
      }

      const pairKeys = pairs.map(([a, b]) => {
        const lo = Math.min(a.drugId, b.drugId);
        const hi = Math.max(a.drugId, b.drugId);
        return { lo, hi };
      });

      const { rows: compatRows } = await db.query(
        `SELECT *
           FROM drug_compatibility
          WHERE (drug_a_id, drug_b_id) IN (
            SELECT UNNEST($1::int[]), UNNEST($2::int[])
          )`,
        [pairKeys.map((p) => p.lo), pairKeys.map((p) => p.hi)]
      );
      const compatIndex = new Map();
      for (const row of compatRows) {
        const key = `${row.drug_a_id}:${row.drug_b_id}`;
        if (!compatIndex.has(key)) compatIndex.set(key, []);
        compatIndex.get(key).push(row);
      }

      const matrix = pairs.map(([a, b]) => {
        const { first, second } = normalizePair(a, b);
        const drugA = byId.get(first.drugId);
        const drugB = byId.get(second.drugId);
        const rowsForPair = compatIndex.get(`${first.drugId}:${second.drugId}`) || [];

        const match = rowsForPair.find(
          (r) => !r.diluent || r.diluent.toUpperCase() === first.diluent.toUpperCase()
        );
        const row = match || rowsForPair[0];

        if (!row) {
          return {
            drugA: drugA.name,
            drugB: drugB.name,
            grade: 'UNKNOWN',
            gradeLabel: GRADE_LABELS.UNKNOWN,
            concentrationAlert: false,
            diluent_match: false,
            source: null,
            notes: 'No compatibility data available for this pair. Consult pharmacy before co-administration.',
          };
        }

        const concA = toMgPerMl(first.concentration, first.unit);
        const concB = toMgPerMl(second.concentration, second.unit);
        const aInRange = inRange(concA, row.drug_a_conc_min, row.drug_a_conc_max);
        const bInRange = inRange(concB, row.drug_b_conc_min, row.drug_b_conc_max);
        const concentrationAlert = !(aInRange && bInRange);

        const diluentMatch = !!row.diluent && row.diluent.toUpperCase() === first.diluent.toUpperCase();

        const alerts = [];
        if (concentrationAlert) {
          alerts.push(
            `CONCENTRATION_OUTSIDE_STUDIED_RANGE: studied ${row.drug_a_conc_min}-${row.drug_a_conc_max} mg/mL (${drugA.name}) and ${row.drug_b_conc_min}-${row.drug_b_conc_max} mg/mL (${drugB.name}).`
          );
        }
        if (!diluentMatch && row.diluent) {
          alerts.push(
            `DILUENT_MISMATCH: compatibility studied in ${row.diluent}; you specified ${first.diluent}.`
          );
        }

        return {
          drugA: drugA.name,
          drugB: drugB.name,
          grade: row.compatibility_grade,
          gradeLabel: GRADE_LABELS[row.compatibility_grade] || GRADE_LABELS.UNKNOWN,
          concentrationAlert,
          diluent_match: diluentMatch,
          source: row.source_reference,
          notes: [row.grade_description, row.notes, ...alerts].filter(Boolean).join(' '),
          studiedDiluent: row.diluent,
          studiedTempC: row.study_temp_celsius,
          studiedHours: row.observation_hours,
          pairId: row.id,
        };
      });

      db.query(
        `INSERT INTO compatibility_queries (drugs_queried, result_summary) VALUES ($1, $2)`,
        [JSON.stringify(drugs), JSON.stringify({ count: matrix.length, grades: matrix.map((m) => m.grade) })]
      ).catch((e) => console.warn('audit log failed', e.message));

      const overall = matrix.some((m) => m.grade === 'C')
        ? 'C'
        : matrix.some((m) => m.grade === 'B')
        ? 'B'
        : matrix.some((m) => m.grade === 'UNKNOWN')
        ? 'UNKNOWN'
        : 'A';

      res.json({
        overall,
        overallLabel: GRADE_LABELS[overall],
        hasConcentrationAlerts: matrix.some((m) => m.concentrationAlert),
        pairs: matrix,
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// POST /api/compatibility/flush-sequence
// ============================================================
router.post(
  '/flush-sequence',
  body('drugIds').isArray({ min: 2, max: 10 }),
  body('drugIds.*').isInt({ min: 1 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const drugIds = [...new Set(req.body.drugIds)];

      const { rows: drugs } = await db.query(
        `SELECT id, name FROM drugs WHERE id = ANY($1::int[])`,
        [drugIds]
      );
      const byId = new Map(drugs.map((r) => [r.id, r]));
      const missing = drugIds.filter((id) => !byId.has(id));
      if (missing.length > 0) {
        return res.status(400).json({ error: 'One or more drugs not found', missing });
      }

      const { rows: compat } = await db.query(
        `SELECT drug_a_id, drug_b_id, compatibility_grade, diluent
           FROM drug_compatibility
          WHERE drug_a_id = ANY($1::int[]) AND drug_b_id = ANY($1::int[])`,
        [drugIds]
      );

      const gradeMap = new Map();
      const diluentMap = new Map();
      for (const row of compat) {
        const k = `${row.drug_a_id}:${row.drug_b_id}`;
        gradeMap.set(k, row.compatibility_grade);
        if (row.diluent) diluentMap.set(k, row.diluent);
      }
      const getGrade = (x, y) => {
        if (x === y) return 'A';
        const lo = Math.min(x, y);
        const hi = Math.max(x, y);
        return gradeMap.get(`${lo}:${hi}`) || 'UNKNOWN';
      };
      const getDiluent = (x, y) => {
        const lo = Math.min(x, y);
        const hi = Math.max(x, y);
        return diluentMap.get(`${lo}:${hi}`) || null;
      };

      const conflictCount = (id) =>
        drugIds.filter((other) => other !== id && getGrade(id, other) === 'C').length;

      const remaining = new Set(drugIds);
      let sortedStart = [...drugIds].sort((a, b) => conflictCount(a) - conflictCount(b));
      const ordered = [];
      let current = sortedStart[0];
      ordered.push(current);
      remaining.delete(current);

      while (remaining.size > 0) {
        const candidates = [...remaining];
        candidates.sort((a, b) => {
          const ga = getGrade(current, a);
          const gb = getGrade(current, b);
          const rank = (g) => (g === 'A' ? 0 : g === 'B' ? 1 : g === 'UNKNOWN' ? 2 : 3);
          return rank(ga) - rank(gb);
        });
        const next = candidates[0];
        ordered.push(next);
        remaining.delete(next);
        current = next;
      }

      const sequence = [];
      let position = 1;
      for (let i = 0; i < ordered.length; i++) {
        const drug = byId.get(ordered[i]);
        sequence.push({
          position: position++,
          action: 'infuse',
          drug: drug.name,
          flushSolution: null,
          volume_mL: null,
          rationale: i === 0 ? 'Start of sequence.' : 'Administer next agent.',
        });

        if (i < ordered.length - 1) {
          const currentId = ordered[i];
          const nextId = ordered[i + 1];
          const grade = getGrade(currentId, nextId);
          const storedDiluent = getDiluent(currentId, nextId);

          if (grade === 'C') {
            const flushSolution = storedDiluent === 'D5W' ? 'D5W' : 'NS';
            sequence.push({
              position: position++,
              action: 'flush',
              drug: null,
              flushSolution,
              volume_mL: 20,
              rationale: `Grade C incompatibility between ${byId.get(currentId).name} and ${byId.get(nextId).name}. Large-volume flush required.`,
            });
          } else if (grade === 'B' || grade === 'UNKNOWN') {
            sequence.push({
              position: position++,
              action: 'flush',
              drug: null,
              flushSolution: 'NS',
              volume_mL: 10,
              rationale:
                grade === 'B'
                  ? `Grade B (conditional) between ${byId.get(currentId).name} and ${byId.get(nextId).name}. Standard flush as precaution.`
                  : `No compatibility data between ${byId.get(currentId).name} and ${byId.get(nextId).name}. Flush as precaution.`,
            });
          }
        }
      }

      res.json({
        order: ordered.map((id) => byId.get(id).name),
        sequence,
        conflicts: compat
          .filter((r) => r.compatibility_grade === 'C')
          .map((r) => ({
            drugA: byId.get(r.drug_a_id)?.name,
            drugB: byId.get(r.drug_b_id)?.name,
          })),
      });
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// GET /api/compatibility/pair?drugAId=&drugBId=
// ============================================================
router.get(
  '/pair',
  query('drugAId').isInt({ min: 1 }),
  query('drugBId').isInt({ min: 1 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const a = parseInt(req.query.drugAId, 10);
      const b = parseInt(req.query.drugBId, 10);
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const { rows } = await db.query(
        `SELECT * FROM drug_compatibility WHERE drug_a_id = $1 AND drug_b_id = $2`,
        [lo, hi]
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  }
);

// ============================================================
// GET /api/compatibility/history
// ============================================================
router.get('/history', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 200);
    const { rows } = await db.query(
      `SELECT id, drugs_queried, result_summary, queried_by, queried_at
         FROM compatibility_queries
        ORDER BY queried_at DESC
        LIMIT $1`,
      [limit]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// GET /api/compatibility/:pairId/flush
// ============================================================
router.get('/:pairId/flush', async (req, res, next) => {
  try {
    const pairId = parseInt(req.params.pairId, 10);
    if (!Number.isInteger(pairId) || pairId < 1) {
      return res.status(400).json({ error: 'Invalid pair id' });
    }
    const { rows } = await db.query(
      `SELECT * FROM flush_sequences WHERE drug_pair_id = $1 ORDER BY id`,
      [pairId]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

module.exports = router;

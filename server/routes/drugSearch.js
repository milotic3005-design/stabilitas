const express = require('express');
const { body, query: vQuery, param, validationResult } = require('express-validator');
const db = require('../db/connection');
const requireApiKey = require('../middleware/requireApiKey');

const router = express.Router();

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

// GET /api/drugs/search?q=vanc
router.get(
  '/search',
  vQuery('q').isString().trim().isLength({ min: 1, max: 100 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const { q } = req.query;
      const { rows } = await db.query(
        `SELECT id, name, rxcui, default_concentration_mg_ml,
                is_vesicant, ph_min, ph_max
           FROM drugs
          WHERE name ILIKE $1 OR rxcui = $2
          ORDER BY
            CASE WHEN LOWER(name) = LOWER($3) THEN 0
                 WHEN LOWER(name) LIKE LOWER($4) THEN 1
                 ELSE 2
            END,
            name
          LIMIT 25`,
        [`%${q}%`, q, q, `${q}%`]
      );
      res.json(rows);
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/drugs/:id
router.get(
  '/:id',
  param('id').isInt({ min: 1 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const { rows } = await db.query(`SELECT * FROM drugs WHERE id = $1`, [req.params.id]);
      if (rows.length === 0) {
        return res.status(404).json({ error: 'Drug not found' });
      }
      res.json(rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/drugs — full list, paginated
router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 500);
    const offset = parseInt(req.query.offset, 10) || 0;
    const { rows } = await db.query(
      `SELECT id, name, rxcui, default_concentration_mg_ml, is_vesicant, ph_min, ph_max
         FROM drugs
        ORDER BY name
        LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/drugs — admin: insert new drug (optionally with a compatibility pair)
router.post(
  '/',
  requireApiKey,
  body('name').isString().trim().isLength({ min: 1, max: 200 }),
  body('rxcui').optional().isString().isLength({ max: 20 }),
  body('default_concentration_mg_ml').optional().isFloat({ min: 0 }),
  body('ph_min').optional().isFloat({ min: 0, max: 14 }),
  body('ph_max').optional().isFloat({ min: 0, max: 14 }),
  body('osmolarity_mosmol_l').optional().isInt({ min: 0 }),
  body('is_vesicant').optional().isBoolean(),
  body('compatibility').optional().isObject(),
  body('compatibility.pair_drug_id').optional().isInt({ min: 1 }),
  body('compatibility.diluent').optional().isString().isLength({ max: 100 }),
  body('compatibility.compatibility_grade').optional().isIn(['A', 'B', 'C']),
  handleValidation,
  async (req, res, next) => {
    const client = await db.getClient();
    try {
      await client.query('BEGIN');

      const {
        name, rxcui, default_concentration_mg_ml,
        ph_min, ph_max, osmolarity_mosmol_l, is_vesicant,
        compatibility,
      } = req.body;

      const insertDrug = await client.query(
        `INSERT INTO drugs
          (name, rxcui, default_concentration_mg_ml, ph_min, ph_max, osmolarity_mosmol_l, is_vesicant)
         VALUES ($1,$2,$3,$4,$5,$6,$7)
         RETURNING *`,
        [
          name,
          rxcui || null,
          default_concentration_mg_ml ?? null,
          ph_min ?? null,
          ph_max ?? null,
          osmolarity_mosmol_l ?? null,
          is_vesicant ?? false,
        ]
      );
      const drug = insertDrug.rows[0];

      let compatRow = null;
      if (compatibility && compatibility.pair_drug_id) {
        const {
          pair_drug_id, diluent,
          drug_a_conc_min, drug_a_conc_max,
          drug_b_conc_min, drug_b_conc_max,
          compatibility_grade, grade_description,
          study_temp_celsius, observation_hours,
          source_reference, last_reviewed, notes,
        } = compatibility;

        const lo = Math.min(drug.id, pair_drug_id);
        const hi = Math.max(drug.id, pair_drug_id);
        const swapped = drug.id > pair_drug_id;

        const insertCompat = await client.query(
          `INSERT INTO drug_compatibility
            (drug_a_id, drug_b_id, diluent,
             drug_a_conc_min, drug_a_conc_max, drug_b_conc_min, drug_b_conc_max,
             compatibility_grade, grade_description,
             study_temp_celsius, observation_hours,
             source_reference, last_reviewed, notes)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
           RETURNING *`,
          [
            lo, hi, diluent || null,
            swapped ? drug_b_conc_min : drug_a_conc_min,
            swapped ? drug_b_conc_max : drug_a_conc_max,
            swapped ? drug_a_conc_min : drug_b_conc_min,
            swapped ? drug_a_conc_max : drug_b_conc_max,
            compatibility_grade || null,
            grade_description || null,
            study_temp_celsius || null,
            observation_hours || null,
            source_reference || null,
            last_reviewed || null,
            notes || null,
          ]
        );
        compatRow = insertCompat.rows[0];
      }

      await client.query('COMMIT');
      res.status(201).json({ drug, compatibility: compatRow });
    } catch (err) {
      await client.query('ROLLBACK');
      next(err);
    } finally {
      client.release();
    }
  }
);

module.exports = router;

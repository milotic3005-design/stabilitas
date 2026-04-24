const express = require('express');
const { body, query, validationResult } = require('express-validator');
const db = require('../db/connection');

const router = express.Router();

function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
}

// POST /api/queries/log
router.post(
  '/log',
  body('drugs_queried').isArray({ min: 1 }),
  body('result_summary').isObject(),
  body('queried_by').optional().isString().isLength({ max: 100 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const { drugs_queried, result_summary, queried_by } = req.body;
      const { rows } = await db.query(
        `INSERT INTO compatibility_queries (drugs_queried, result_summary, queried_by)
         VALUES ($1, $2, $3)
         RETURNING id, queried_at`,
        [JSON.stringify(drugs_queried), JSON.stringify(result_summary), queried_by || null]
      );
      res.status(201).json(rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/queries/history?limit=20
router.get(
  '/history',
  query('limit').optional().isInt({ min: 1, max: 200 }),
  handleValidation,
  async (req, res, next) => {
    try {
      const limit = parseInt(req.query.limit, 10) || 20;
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
  }
);

module.exports = router;

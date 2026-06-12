import express from 'express';
import { requireRole } from '../middleware/auth.js';
import { ROLE_LEVELS } from '../config/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import pool from '../config/db.js';

const router = express.Router();

router.get(
  '/',
  requireRole(ROLE_LEVELS.RB),
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 25);
    const offset = (page - 1) * limit;
    const clauses = [];
    const values = [];

    if (req.query.userId) {
      values.push(Number(req.query.userId));
      clauses.push(`user_id = $${values.length}`);
    }

    if (req.query.action) {
      values.push(req.query.action);
      clauses.push(`action_type = $${values.length}`);
    }

    if (req.query.fromDate) {
      values.push(req.query.fromDate);
      clauses.push(`created_at::date >= $${values.length}`);
    }

    if (req.query.toDate) {
      values.push(req.query.toDate);
      clauses.push(`created_at::date <= $${values.length}`);
    }

    const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const [dataResult, countResult] = await Promise.all([
      pool.query(
        `SELECT * FROM audit_log ${whereClause} ORDER BY created_at DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      ),
      pool.query(`SELECT COUNT(*)::int AS total FROM audit_log ${whereClause}`, values),
    ]);

    res.json({
      logs: dataResult.rows,
      pagination: {
        page,
        limit,
        total: countResult.rows[0].total,
      },
    });
  })
);

export default router;

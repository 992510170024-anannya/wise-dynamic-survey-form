import express from 'express';
import { requireRole } from '../middleware/auth.js';
import { ROLE_LEVELS } from '../config/constants.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import pool from '../config/db.js';

const router = express.Router();
const ACTION_ALIASES = Object.freeze({
  CREATED: 'CREATE',
  UPDATED: 'UPDATE',
  DELETED: 'DELETE',
  SUBMITTED: 'SUBMIT',
});

function normalizeAction(action) {
  const value = String(action || '').trim().toUpperCase();

  return ACTION_ALIASES[value] || value;
}

router.get(
  '/',
  requireRole(ROLE_LEVELS.RB),
  asyncHandler(async (req, res) => {
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 25);
    const offset = (page - 1) * limit;
    const clauses = [];
    const values = [];
    const search = String(req.query.search || '').trim();

if (req.query.userId) {
  values.push(Number(req.query.userId));
  clauses.push(`al.user_id = $${values.length}`);
}

if (search) {
  values.push(`%${search}%`);
  clauses.push(`(
    action_type ILIKE $${values.length}
    OR entity_type ILIKE $${values.length}
    OR entity_id::text ILIKE $${values.length}
    OR user_id::text ILIKE $${values.length}
    OR new_value::text ILIKE $${values.length}
    OR old_value::text ILIKE $${values.length}
  )`);
}

if (req.query.action) {
  values.push(normalizeAction(req.query.action));
  clauses.push(`UPPER(action_type) = $${values.length}`);
}

    if (req.query.fromDate) {
      values.push(req.query.fromDate);
      clauses.push(`al.created_at::date >= $${values.length}`);
    }

    if (req.query.toDate) {
      values.push(req.query.toDate);
      clauses.push(`al.created_at::date <= $${values.length}`);
    }

    const whereClause = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

    const [dataResult, countResult] = await Promise.all([
      pool.query(
        `SELECT
           al.*,
           ua.username,
           ua.full_name,
           r.role_name,
           CASE
             WHEN r.role_level = 'ZONAL' THEN 'NR'
             WHEN r.role_level = 'WORKSHOP' THEN 'WS'
             ELSE r.role_level
           END AS role_level,
           o.org_code,
           o.org_desc
         FROM audit_log al
         LEFT JOIN user_account ua ON ua.user_id = al.user_id
         LEFT JOIN role r ON r.role_id = ua.role_id
         LEFT JOIN organization o ON o.org_id = ua.org_id
         ${whereClause}
         ORDER BY al.created_at DESC
         LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      ),
      pool.query(`SELECT COUNT(*)::int AS total FROM audit_log al ${whereClause}`, values),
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

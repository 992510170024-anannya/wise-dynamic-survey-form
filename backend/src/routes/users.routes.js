//import { requireAuth, requireRole } from '../middleware/auth.js';

//import bcrypt from 'bcrypt';
import express from 'express';
import { ROLE_LEVELS } from '../config/constants.js';
import pool from '../config/db.js';
import { requireRole } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = express.Router();

function normalizeRoleLevelSql(alias = 'r') {
  return `CASE
    WHEN ${alias}.role_level = 'ZONAL' THEN 'NR'
    WHEN ${alias}.role_level = 'WORKSHOP' THEN 'WS'
    ELSE ${alias}.role_level
  END`;
}

router.get(
  '/',
  requireRole(ROLE_LEVELS.RB),
  asyncHandler(async (_req, res) => {
    const [usersResult, summaryResult] = await Promise.all([
      pool.query(
        `SELECT
           ua.user_id,
           ua.username,
           ua.full_name,
           ua.email,
           ua.is_active,
           ua.created_at,
           ua.updated_at,
           r.role_name,
           ${normalizeRoleLevelSql()} AS role_level,
           o.org_id,
           o.org_code,
           o.org_desc,
           o.org_type,
           COALESCE(audit_stats.login_count, 0)::int AS login_count,
           COALESCE(audit_stats.write_count, 0)::int AS write_count,
           audit_stats.last_activity_at
         FROM user_account ua
         JOIN role r ON r.role_id = ua.role_id
         JOIN organization o ON o.org_id = ua.org_id
         LEFT JOIN (
           SELECT
             user_id,
             COUNT(*) FILTER (WHERE action_type = 'LOGIN') AS login_count,
             COUNT(*) FILTER (WHERE action_type <> 'LOGIN') AS write_count,
             MAX(created_at) AS last_activity_at
           FROM audit_log
           GROUP BY user_id
         ) audit_stats ON audit_stats.user_id = ua.user_id
         ORDER BY r.role_id, o.org_code, ua.username`
      ),
      pool.query(
        `SELECT
           COUNT(*)::int AS total_users,
           COUNT(*) FILTER (WHERE ua.is_active)::int AS active_users,
           COUNT(*) FILTER (WHERE ${normalizeRoleLevelSql()} = 'RB')::int AS rb_users,
           COUNT(*) FILTER (WHERE ${normalizeRoleLevelSql()} = 'NR')::int AS zone_users,
           COUNT(*) FILTER (WHERE ${normalizeRoleLevelSql()} = 'WS')::int AS workshop_users
         FROM user_account ua
         JOIN role r ON r.role_id = ua.role_id`
      ),
    ]);

    res.json({
      users: usersResult.rows,
      summary: summaryResult.rows[0],
    });
  })
);

   
export default router;

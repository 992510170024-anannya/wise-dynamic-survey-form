import pool from '../config/db.js';
import { ROLE_LEVELS } from '../config/constants.js';

/**
 * Returns a WHERE clause fragment and parameters for organization subtree scoping.
 * @param {object} user Authenticated user payload.
 * @param {string} columnName Qualified org-id column name.
 * @returns {{clause:string, params:Array<number>}}
 */
export function buildOrgScope(user, columnName) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    return { clause: '1=1', params: [] };
  }

  if (user.roleLevel === ROLE_LEVELS.NR) {
    return {
      clause: `${columnName} IN (
        WITH RECURSIVE subtree AS (
          SELECT org_id FROM organization WHERE org_id = $1
          UNION ALL
          SELECT o.org_id FROM organization o
          JOIN subtree s ON o.parent_org_id = s.org_id
        )
        SELECT org_id FROM subtree
      )`,
      params: [user.orgId],
    };
  }

  return { clause: `${columnName} = $1`, params: [user.orgId] };
}

/**
 * Returns the full organization subtree for the given org ID.
 * @param {number} orgId Organization identifier.
 * @returns {Promise<object[]>}
 */
export async function getOrganizationSubtree(orgId) {
  const result = await pool.query(
    `WITH RECURSIVE subtree AS (
       SELECT * FROM organization WHERE org_id = $1
       UNION ALL
       SELECT o.* FROM organization o
       JOIN subtree s ON o.parent_org_id = s.org_id
     )
     SELECT * FROM subtree ORDER BY org_level, org_code`,
    [orgId]
  );

  return result.rows;
}

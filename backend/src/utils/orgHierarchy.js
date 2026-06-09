// src/utils/orgHierarchy.js

const pool = require("../db"); // PostgreSQL connection (you already planned this)

/**
 * Get full organization tree
 * (RB → Zones → Workshops)
 */
const getAllOrganizations = async () => {
  const result = await pool.query(`
    SELECT org_id, parent_org_id, org_level, org_code
    FROM ORGANIZATION
  `);

  return result.rows;
};

/**
 * Build tree structure from flat org list
 */
const buildOrgTree = (orgs, parentId = null) => {
  const tree = [];

  for (const org of orgs) {
    if (org.parent_org_id === parentId) {
      const children = buildOrgTree(orgs, org.org_id);

      tree.push({
        orgId: org.org_id,
        parentId: org.parent_org_id,
        level: org.org_level,
        code: org.org_code,
        children,
      });
    }
  }

  return tree;
};

/**
 * Get all child org IDs recursively
 * Example: Zone → all workshops under it
 */
const getChildOrgIds = (orgs, parentId) => {
  let ids = [];

  for (const org of orgs) {
    if (org.parent_org_id === parentId) {
      ids.push(org.org_id);

      const childIds = getChildOrgIds(orgs, org.org_id);
      ids = ids.concat(childIds);
    }
  }

  return ids;
};

/**
 * MAIN FUNCTION 🚀
 * Returns accessible org IDs based on user role
 */
const getAccessibleOrgIds = async (user) => {
  const orgs = await getAllOrganizations();

  const userOrgId = user.orgId;
  const roleLevel = user.roleLevel;

  // 🔴 RB (Railway Board) → full access
  if (roleLevel === "RB") {
    return orgs.map((o) => o.org_id);
  }

  // 🟠 ZONE → all children (workshops under zone)
  if (roleLevel === "ZONAL") {
    const childIds = getChildOrgIds(orgs, userOrgId);
    return [userOrgId, ...childIds];
  }

  // 🟢 WORKSHOP → only itself
  if (roleLevel === "WORKSHOP") {
    return [userOrgId];
  }

  // default safety
  return [userOrgId];
};

module.exports = {
  getAllOrganizations,
  buildOrgTree,
  getChildOrgIds,
  getAccessibleOrgIds,
};
const db = require('../db');
const { ROLES } = require('../config/constants');

/**
 * Get full organization tree
 * (RB → Zones → Workshops)
 */
const getAllOrganizations = async () => {
  const result = await db.query(`
    SELECT
      org_id,
      org_code,
      org_type,
      org_desc,
      parent_org_id,
      org_level,
      state,
      district,
      address,
      pincode,
      is_active
    FROM organization
    WHERE is_active = TRUE
    ORDER BY org_level, org_code
  `);

  return result.rows;
};

/**
 * Build tree structure from flat org list
 */
const buildOrgTree = (orgs, parentId) => {
  const orgIds = new Set(orgs.map((org) => org.org_id));
  const isRoot = (org) =>
    parentId === undefined
      ? org.parent_org_id === null || !orgIds.has(org.parent_org_id)
      : org.parent_org_id === parentId;

  const tree = [];

  for (const org of orgs) {
    if (isRoot(org)) {
      const children = buildOrgTree(orgs, org.org_id);

      tree.push({
        orgId: org.org_id,
        orgCode: org.org_code,
        orgType: org.org_type,
        orgDesc: org.org_desc,
        parentId: org.parent_org_id,
        level: org.org_level,
        state: org.state,
        district: org.district,
        address: org.address,
        pincode: org.pincode,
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
  if (!user || !user.orgId) return [];

  const orgs = await getAllOrganizations();

  const userOrgId = user.orgId;
  const roleLevel = String(user.roleLevel || '').toUpperCase();
  const roleName = String(user.roleName || '').toUpperCase();

  if (roleName === ROLES.RB_ADMIN || roleLevel === 'RB') {
    return orgs.map((o) => o.org_id);
  }

  if (roleName === ROLES.ZONE_OFFICER || roleLevel === 'ZONAL') {
    const childIds = getChildOrgIds(orgs, userOrgId);
    return [userOrgId, ...childIds];
  }

  if (roleName === ROLES.WORKSHOP_USER || roleLevel === 'WORKSHOP') {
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

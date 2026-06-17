import pool from '../config/db.js';
import { ROLE_LEVELS } from '../config/constants.js';
import { createError } from '../utils/errors.js';
import { getOrganizationSubtree } from './scope.service.js';

/**
 * Lists organizations visible to the current user.
 * @param {object} user Authenticated user payload.
 * @returns {Promise<object[]>}
 */
export async function listOrganizations(user) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    const result = await pool.query('SELECT * FROM organization ORDER BY org_level, org_code');
    return result.rows;
  }

  if (user.roleLevel === ROLE_LEVELS.NR) {
    return getOrganizationSubtree(user.orgId);
  }

  const result = await pool.query('SELECT * FROM organization WHERE org_id = $1', [user.orgId]);
  return result.rows;
}

/**
 * Fetches a single organization by ID.
 * @param {number} orgId Organization identifier.
 * @returns {Promise<object | null>}
 */
export async function getOrganizationById(orgId) {
  const result = await pool.query('SELECT * FROM organization WHERE org_id = $1', [orgId]);
  return result.rows[0] || null;
}

/**
 * Creates a new organization.
 * @param {object} data Organization payload.
 * @returns {Promise<object>}
 */
export async function createOrganization(data) {
  const result = await pool.query(
    `INSERT INTO organization (
       org_code, org_type, org_desc, parent_org_id, org_level, num_code, latitude, longitude,
       state, district, address, pincode, aims_au_no, aims_gu_no, hrms_code, is_active, updated_at
     ) VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8,
       $9, $10, $11, $12, $13, $14, $15, COALESCE($16, TRUE), NOW()
     ) RETURNING *`,
    [
      data.org_code,
      data.org_type,
      data.org_desc || null,
      data.parent_org_id || null,
      data.org_level,
      data.num_code || null,
      data.latitude || null,
      data.longitude || null,
      data.state || null,
      data.district || null,
      data.address || null,
      data.pincode || null,
      data.aims_au_no || null,
      data.aims_gu_no || null,
      data.hrms_code || null,
      data.is_active,
    ]
  );

  return result.rows[0];
}

/**
 * Updates an existing organization.
 * @param {number} orgId Organization identifier.
 * @param {object} data Organization payload.
 * @returns {Promise<{previous:object,current:object}>}
 */
export async function updateOrganization(orgId, data) {
  const existing = await getOrganizationById(orgId);

  if (!existing) {
    throw createError(404, 'ORG_NOT_FOUND', 'Organization not found.');
  }

  const result = await pool.query(
    `UPDATE organization SET
       org_code = $1,
       org_type = $2,
       org_desc = $3,
       parent_org_id = $4,
       org_level = $5,
       num_code = $6,
       latitude = $7,
       longitude = $8,
       state = $9,
       district = $10,
       address = $11,
       pincode = $12,
       aims_au_no = $13,
       aims_gu_no = $14,
       hrms_code = $15,
       is_active = $16,
       updated_at = NOW()
     WHERE org_id = $17
     RETURNING *`,
    [
      data.org_code,
      data.org_type,
      data.org_desc || null,
      data.parent_org_id || null,
      data.org_level,
      data.num_code || null,
      data.latitude || null,
      data.longitude || null,
      data.state || null,
      data.district || null,
      data.address || null,
      data.pincode || null,
      data.aims_au_no || null,
      data.aims_gu_no || null,
      data.hrms_code || null,
      data.is_active ?? true,
      orgId,
    ]
  );

  return { previous: existing, current: result.rows[0] };
}

/**
 * Lists immediate children for an organization.
 * @param {number} orgId Organization identifier.
 * @param {object} user Authenticated user payload.
 * @returns {Promise<object[]>}
 */
export async function listOrganizationChildren(orgId, user) {
  if (user.roleLevel === ROLE_LEVELS.WS && user.orgId !== orgId) {
    throw createError(403, 'FORBIDDEN', 'You do not have access to this organization.');
  }

  const result = await pool.query(
    'SELECT * FROM organization WHERE parent_org_id = $1 ORDER BY org_code',
    [orgId]
  );

  return result.rows;
}

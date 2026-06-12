import { AUDIT_ACTIONS } from '../config/constants.js';
import {
  createOrganization,
  getOrganizationById,
  listOrganizationChildren,
  listOrganizations,
  updateOrganization,
} from '../services/org.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createError } from '../utils/errors.js';

/**
 * Lists organizations in the current user's scope.
 */
export const listOrgs = asyncHandler(async (req, res) => {
  const orgs = await listOrganizations(req.user);
  res.json({ orgs });
});

/**
 * Creates a new organization.
 */
export const createOrg = asyncHandler(async (req, res) => {
  const org = await createOrganization(req.body);
  req.audit = {
    actionType: AUDIT_ACTIONS.CREATE,
    entityType: 'organization',
    entityId: org.org_id,
    newValue: org,
  };
  res.status(201).json({ org });
});

/**
 * Updates an existing organization.
 */
export const updateOrg = asyncHandler(async (req, res) => {
  const result = await updateOrganization(Number(req.params.id), req.body);
  req.audit = {
    actionType: AUDIT_ACTIONS.UPDATE,
    entityType: 'organization',
    entityId: result.current.org_id,
    oldValue: result.previous,
    newValue: result.current,
  };
  res.json({ org: result.current });
});

/**
 * Lists immediate child organizations.
 */
export const listOrgChildren = asyncHandler(async (req, res) => {
  const organization = await getOrganizationById(Number(req.params.id));

  if (!organization) {
    throw createError(404, 'ORG_NOT_FOUND', 'Organization not found.');
  }

  const children = await listOrganizationChildren(organization.org_id, req.user);
  res.json({ children });
});

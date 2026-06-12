import { AUDIT_ACTIONS } from '../config/constants.js';
import pool from '../config/db.js';
import {
  createSubmission,
  getSubmissionById,
  listAssignedTemplates,
  listSubmissions,
  reviewSubmission,
} from '../services/submission.service.js';
import { buildOrgScope } from '../services/scope.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createError } from '../utils/errors.js';

/**
 * Creates a standard submission audit payload.
 * @param {string} actionType Audit action.
 * @param {object} result Service result payload.
 * @returns {object}
 */
function buildSubmissionAudit(actionType, result) {
  return {
    actionType,
    entityType: 'form_submission',
    entityId: result.current?.submission_id || result.submission_id || null,
    oldValue: result.previous || null,
    newValue: result.current || result,
  };
}

/**
 * Lists submissions in the current user's scope.
 */
export const listSubmissionsHandler = asyncHandler(async (req, res) => {
  const submissions = await listSubmissions(req.user);
  res.json({ submissions });
});

/**
 * Creates a new workshop submission.
 */
export const createSubmissionHandler = asyncHandler(async (req, res) => {
  const submission = await createSubmission(req.user, req.body);
  req.audit = buildSubmissionAudit(AUDIT_ACTIONS.SUBMIT, submission);
  res.status(201).json({ submission });
});

/**
 * Retrieves a single submission by identifier.
 */
export const getSubmissionHandler = asyncHandler(async (req, res) => {
  const submission = await getSubmissionById(Number(req.params.id));

  if (!submission) {
    throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found.');
  }

  if (req.user.roleLevel === 'WS' && req.user.orgId !== submission.submitted_by_org) {
    throw createError(403, 'FORBIDDEN', 'You do not have access to this submission.');
  }

  if (req.user.roleLevel === 'NR') {
    const scope = buildOrgScope(req.user, 'org_id');
    const result = await pool.query(
      `SELECT 1 FROM organization WHERE ${scope.clause} AND org_id = $${scope.params.length + 1}`,
      [...scope.params, submission.submitted_by_org]
    );

    if (result.rowCount === 0) {
      throw createError(403, 'FORBIDDEN', 'You do not have access to this submission.');
    }
  }

  res.json({ submission });
});

/**
 * Marks a submission as reviewed.
 */
export const reviewSubmissionHandler = asyncHandler(async (req, res) => {
  const result = await reviewSubmission(req.user, Number(req.params.id), req.body.remarks);
  req.audit = buildSubmissionAudit(AUDIT_ACTIONS.UPDATE, result);
  res.json({ submission: result.current });
});

/**
 * Lists workshop-assigned templates pending submission for the chosen period.
 */
export const listAssignedTemplatesHandler = asyncHandler(async (req, res) => {
  const periodMonth = Number(req.query.periodMonth || new Date().getMonth() + 1);
  const periodYear = Number(req.query.periodYear || new Date().getFullYear());
  const templates = await listAssignedTemplates(req.user, periodMonth, periodYear);
  res.json({ templates });
});

import pool from '../config/db.js';
import { FIELD_TYPES, ROLE_LEVELS, SUBMISSION_STATUS, TEMPLATE_STATUS } from '../config/constants.js';
import { createError } from '../utils/errors.js';
import { buildOrgScope } from './scope.service.js';
import { assertTemplateReadAccess, getTemplateById } from './template.service.js';

function normalizeResponses(values = [], multiValues = []) {
  const single = new Map();
  const multi = new Map();

  values.forEach((value) => {
    single.set(Number(value.field_id), value.response_value);
  });

  multiValues.forEach((value) => {
    const fieldId = Number(value.field_id);
    const current = multi.get(fieldId) || [];
    current.push(Number(value.option_id));
    multi.set(fieldId, current);
  });

  return { single, multi };
}

function validateSubmissionPayload(template, values, multiValues) {
  const responses = normalizeResponses(values, multiValues);

  template.fields.forEach((field) => {
    const singleValue = responses.single.get(field.field_id);
    const multiValue = responses.multi.get(field.field_id);
    const hasValue = field.field_type === FIELD_TYPES.MULTI_SELECT
      ? (multiValue?.length || 0) > 0
      : singleValue !== undefined && singleValue !== null && singleValue !== '';

    if (field.is_required && !hasValue) {
      throw createError(400, 'VALIDATION_ERROR', `${field.field_label} is required.`);
    }

    if (!hasValue) return;

    if (field.field_type === FIELD_TYPES.NUMBER) {
      const numberValue = Number(singleValue);
      if (Number.isNaN(numberValue)) {
        throw createError(400, 'VALIDATION_ERROR', `${field.field_label} must be a number.`);
      }

      const rules = field.validation_rules || {};
      if (rules.min !== undefined && numberValue < Number(rules.min)) {
        throw createError(400, 'VALIDATION_ERROR', `${field.field_label} must be at least ${rules.min}.`);
      }
      if (rules.max !== undefined && numberValue > Number(rules.max)) {
        throw createError(400, 'VALIDATION_ERROR', `${field.field_label} must be at most ${rules.max}.`);
      }
    }
  });
}

export async function listSubmissions(user) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const result = await pool.query(
    `SELECT fs.*, dt.template_name, o.org_code, reviewer.username AS reviewed_by_username
     FROM form_submission fs
     JOIN dynamic_template dt ON dt.template_id = fs.template_id
     JOIN organization o ON o.org_id = fs.submitted_by_org
     LEFT JOIN user_account reviewer ON reviewer.user_id = fs.reviewed_by
     WHERE ${scope.clause}
     ORDER BY fs.created_at DESC, fs.submission_id DESC`,
    scope.params
  );

  return result.rows;
}

export async function getSubmissionById(submissionId) {
  const submissionResult = await pool.query(
    `SELECT fs.*, dt.template_name, o.org_code, submitter.username AS submitted_by_username,
            reviewer.username AS reviewed_by_username
     FROM form_submission fs
     JOIN dynamic_template dt ON dt.template_id = fs.template_id
     JOIN organization o ON o.org_id = fs.submitted_by_org
     JOIN user_account submitter ON submitter.user_id = fs.submitted_by_user
     LEFT JOIN user_account reviewer ON reviewer.user_id = fs.reviewed_by
     WHERE fs.submission_id = $1`,
    [submissionId]
  );

  const submission = submissionResult.rows[0];
  if (!submission) return null;

  const valuesResult = await pool.query(
    `SELECT sv.*, tf.field_label, tf.field_key, tf.field_type
     FROM submission_value sv
     JOIN template_field tf ON tf.field_id = sv.field_id
     WHERE sv.submission_id = $1
     ORDER BY tf.display_order`,
    [submissionId]
  );
  const multiResult = await pool.query(
    `SELECT smv.*, tf.field_label, tf.field_key, fo.option_label, fo.option_value
     FROM submission_multi_value smv
     JOIN template_field tf ON tf.field_id = smv.field_id
     JOIN field_option fo ON fo.option_id = smv.option_id
     WHERE smv.submission_id = $1
     ORDER BY tf.display_order, fo.display_order`,
    [submissionId]
  );

  return { ...submission, values: valuesResult.rows, multi_values: multiResult.rows };
}

export async function createSubmission(user, payload) {
  const template = await getTemplateById(payload.template_id);

  if (!template) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  await assertTemplateReadAccess(user, template);

  if (template.status !== TEMPLATE_STATUS.PUBLISHED) {
    throw createError(400, 'TEMPLATE_NOT_PUBLISHED', 'Only published templates can be submitted.');
  }

  const assigned = template.targets.find((target) => target.target_org_id === user.orgId && target.is_active);
  if (!assigned) {
    throw createError(403, 'FORBIDDEN', 'This template is not assigned to your workshop.');
  }

  validateSubmissionPayload(template, payload.values, payload.multi_values);

  const duplicateCheck = await pool.query(
    `SELECT 1 FROM form_submission
     WHERE template_id = $1 AND submitted_by_org = $2 AND period_month = $3 AND period_year = $4`,
    [payload.template_id, user.orgId, payload.period_month, payload.period_year]
  );

  if (duplicateCheck.rowCount > 0) {
    throw createError(409, 'DUPLICATE_SUBMISSION', 'A submission already exists for this template and period.');
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const submissionResult = await client.query(
      `INSERT INTO form_submission (
         template_id, submitted_by_org, submitted_by_user, status, period_month, period_year, submitted_at, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING *`,
      [payload.template_id, user.orgId, user.userId, SUBMISSION_STATUS.SUBMITTED, payload.period_month, payload.period_year]
    );

    const submission = submissionResult.rows[0];

    for (const value of payload.values || []) {
      if (value.response_value === undefined || value.response_value === null || value.response_value === '') continue;

      await client.query(
        'INSERT INTO submission_value (submission_id, field_id, response_value) VALUES ($1, $2, $3)',
        [submission.submission_id, value.field_id, String(value.response_value)]
      );
    }

    for (const multiValue of payload.multi_values || []) {
      await client.query(
        'INSERT INTO submission_multi_value (submission_id, field_id, option_id) VALUES ($1, $2, $3)',
        [submission.submission_id, multiValue.field_id, multiValue.option_id]
      );
    }

    await client.query('COMMIT');
    return getSubmissionById(submission.submission_id);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function reviewSubmission(user, submissionId, remarks) {
  const existing = await getSubmissionById(submissionId);
  if (!existing) throw createError(404, 'SUBMISSION_NOT_FOUND', 'Submission not found.');
  if (user.roleLevel === ROLE_LEVELS.WS) throw createError(403, 'FORBIDDEN', 'Workshop users cannot review submissions.');

  const scope = buildOrgScope(user, 'org_id');
  const result = await pool.query(
    `SELECT 1 FROM organization WHERE ${scope.clause} AND org_id = $${scope.params.length + 1}`,
    [...scope.params, existing.submitted_by_org]
  );

  if (result.rowCount === 0) {
    throw createError(403, 'FORBIDDEN', 'You do not have access to this submission.');
  }

  await pool.query(
    `UPDATE form_submission
     SET status = $1, reviewed_at = NOW(), reviewed_by = $2, remarks = $3, updated_at = NOW()
     WHERE submission_id = $4`,
    [SUBMISSION_STATUS.APPROVED, user.userId, remarks || null, submissionId]
  );

  return { previous: existing, current: await getSubmissionById(submissionId) };
}

export async function listAssignedTemplates(user, periodMonth, periodYear) {
  const result = await pool.query(
    `SELECT dt.*
     FROM dynamic_template dt
     JOIN template_target tt ON tt.template_id = dt.template_id
     WHERE tt.target_org_id = $1
       AND tt.is_active = TRUE
       AND dt.status = $2
       AND NOT EXISTS (
         SELECT 1 FROM form_submission fs
         WHERE fs.template_id = dt.template_id
           AND fs.submitted_by_org = $1
           AND fs.period_month = $3
           AND fs.period_year = $4
       )
     ORDER BY dt.template_name`,
    [user.orgId, TEMPLATE_STATUS.PUBLISHED, periodMonth, periodYear]
  );

  return result.rows;
}

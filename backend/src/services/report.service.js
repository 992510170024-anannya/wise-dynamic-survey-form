import pool from '../config/db.js';
import { FIELD_TYPES, SUBMISSION_STATUS } from '../config/constants.js';
import { createError } from '../utils/errors.js';
import { buildOrgScope } from './scope.service.js';
import { assertTemplateReadAccess, getTemplateById, listTemplates } from './template.service.js';

const TEXT_FILTER_TYPES = new Set([
  FIELD_TYPES.TEXT,
  FIELD_TYPES.TEXTAREA,
  FIELD_TYPES.EMAIL,
  FIELD_TYPES.FILE_UPLOAD,
]);

const EXACT_FILTER_TYPES = new Set([
  FIELD_TYPES.NUMBER,
  FIELD_TYPES.DATE,
  FIELD_TYPES.SELECT,
  FIELD_TYPES.RADIO,
  FIELD_TYPES.CHECKBOX,
]);

const BASE_COLUMNS = [
  { key: 'submission_id', label: 'Submission ID' },
  { key: 'template_name', label: 'Template' },
  { key: 'workshop_code', label: 'Workshop Code' },
  { key: 'workshop_name', label: 'Workshop Name' },
  { key: 'period', label: 'Period' },
  { key: 'status', label: 'Status' },
  { key: 'submitted_at', label: 'Submitted At' },
];

function nextParam(params, value) {
  params.push(value);
  return `$${params.length}`;
}

function parseOptionalInt(value, fieldName) {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw createError(400, 'VALIDATION_ERROR', `${fieldName} must be a number.`);
  }

  return parsed;
}

function parseRequiredInt(value, fieldName) {
  const parsed = parseOptionalInt(value, fieldName);

  if (parsed === null) {
    throw createError(400, 'VALIDATION_ERROR', `${fieldName} is required.`);
  }

  return parsed;
}

function getFieldColumnKey(field) {
  return `field_${field.field_id}`;
}

function buildColumns(fields) {
  return [
    ...BASE_COLUMNS,
    ...fields.map((field) => ({
      key: getFieldColumnKey(field),
      label: field.field_label,
      fieldKey: field.field_key,
      fieldType: field.field_type,
    })),
  ];
}

async function getAccessibleTemplate(user, templateId) {
  const template = await getTemplateById(templateId);

  if (!template) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  await assertTemplateReadAccess(user, template);
  return template;
}

function selectReportFields(template, requestedFieldKeys = []) {
  const requested = Array.isArray(requestedFieldKeys)
    ? requestedFieldKeys.map((fieldKey) => String(fieldKey))
    : [];

  if (requested.length === 0) {
    return template.fields;
  }

  const fieldsByKey = new Map(template.fields.map((field) => [field.field_key, field]));
  const unknownField = requested.find((fieldKey) => !fieldsByKey.has(fieldKey));

  if (unknownField) {
    throw createError(400, 'VALIDATION_ERROR', `Unknown report field: ${unknownField}.`);
  }

  return requested.map((fieldKey) => fieldsByKey.get(fieldKey));
}

function addResponseFilter(conditions, params, field, rawValue) {
  if (rawValue === undefined || rawValue === null || rawValue === '') {
    return;
  }

  const value = String(rawValue).trim();
  if (!value) {
    return;
  }

  const fieldParam = nextParam(params, field.field_id);

  if (field.field_type === FIELD_TYPES.MULTI_SELECT) {
    const valueParam = nextParam(params, value);
    const searchParam = nextParam(params, `%${value}%`);

    conditions.push(`
      EXISTS (
        SELECT 1
        FROM submission_multi_value smv
        JOIN field_option fo ON fo.option_id = smv.option_id
        WHERE smv.submission_id = fs.submission_id
          AND smv.field_id = ${fieldParam}
          AND (
            fo.option_value = ${valueParam}
            OR fo.option_label ILIKE ${searchParam}
          )
      )
    `);
    return;
  }

  const operator = TEXT_FILTER_TYPES.has(field.field_type) ? 'ILIKE' : '=';
  const filterValue = TEXT_FILTER_TYPES.has(field.field_type) ? `%${value}%` : value;
  const valueParam = nextParam(params, filterValue);

  if (!TEXT_FILTER_TYPES.has(field.field_type) && !EXACT_FILTER_TYPES.has(field.field_type)) {
    conditions.push(`
      EXISTS (
        SELECT 1
        FROM submission_value sv
        WHERE sv.submission_id = fs.submission_id
          AND sv.field_id = ${fieldParam}
          AND sv.response_value ILIKE ${valueParam}
      )
    `);
    return;
  }

  conditions.push(`
    EXISTS (
      SELECT 1
      FROM submission_value sv
      WHERE sv.submission_id = fs.submission_id
        AND sv.field_id = ${fieldParam}
        AND sv.response_value ${operator} ${valueParam}
    )
  `);
}

function addReportFilters(conditions, params, template, filters = {}) {
  const fieldsByKey = new Map(template.fields.map((field) => [field.field_key, field]));

  Object.entries(filters || {}).forEach(([fieldKey, value]) => {
    const field = fieldsByKey.get(fieldKey);

    if (!field) {
      throw createError(400, 'VALIDATION_ERROR', `Unknown filter field: ${fieldKey}.`);
    }

    addResponseFilter(conditions, params, field, value);
  });
}

async function getSubmissionRows(user, template, body) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const params = [...scope.params];
  const conditions = [scope.clause];

  conditions.push(`fs.template_id = ${nextParam(params, template.template_id)}`);

  const workshopId = parseOptionalInt(body.workshopId, 'workshopId');
  if (workshopId !== null) {
    conditions.push(`fs.submitted_by_org = ${nextParam(params, workshopId)}`);
  }

  const periodMonth = parseOptionalInt(body.periodMonth, 'periodMonth');
  if (periodMonth !== null) {
    if (periodMonth < 1 || periodMonth > 12) {
      throw createError(400, 'VALIDATION_ERROR', 'periodMonth must be between 1 and 12.');
    }
    conditions.push(`fs.period_month = ${nextParam(params, periodMonth)}`);
  }

  const periodYear = parseOptionalInt(body.periodYear, 'periodYear');
  if (periodYear !== null) {
    if (periodYear < 2000 || periodYear > 2100) {
      throw createError(400, 'VALIDATION_ERROR', 'periodYear must be between 2000 and 2100.');
    }
    conditions.push(`fs.period_year = ${nextParam(params, periodYear)}`);
  }

  if (body.status) {
    const status = String(body.status).toUpperCase();
    if (!Object.values(SUBMISSION_STATUS).includes(status)) {
      throw createError(400, 'VALIDATION_ERROR', 'Invalid submission status.');
    }
    conditions.push(`fs.status = ${nextParam(params, status)}`);
  }

  addReportFilters(conditions, params, template, body.filters);

  const result = await pool.query(
    `SELECT
       fs.submission_id,
       fs.period_month,
       fs.period_year,
       fs.status,
       fs.submitted_at,
       dt.template_name,
       o.org_code AS workshop_code,
       o.org_desc AS workshop_name
     FROM form_submission fs
     JOIN dynamic_template dt ON dt.template_id = fs.template_id
     JOIN organization o ON o.org_id = fs.submitted_by_org
     WHERE ${conditions.join(' AND ')}
     ORDER BY fs.period_year DESC, fs.period_month DESC, o.org_code, fs.submission_id DESC`,
    params
  );

  return result.rows;
}

async function getReportValues(submissionIds, fields) {
  if (submissionIds.length === 0 || fields.length === 0) {
    return { singleValues: [], multiValues: [] };
  }

  const fieldIds = fields.map((field) => field.field_id);

  const [singleResult, multiResult] = await Promise.all([
    pool.query(
      `SELECT
         sv.submission_id,
         tf.field_id,
         sv.response_value
       FROM submission_value sv
       JOIN template_field tf ON tf.field_id = sv.field_id
       WHERE sv.submission_id = ANY($1::int[])
         AND sv.field_id = ANY($2::int[])
       ORDER BY sv.submission_id, tf.display_order`,
      [submissionIds, fieldIds]
    ),
    pool.query(
      `SELECT
         smv.submission_id,
         tf.field_id,
         string_agg(fo.option_label, ', ' ORDER BY fo.display_order, fo.option_label) AS response_value
       FROM submission_multi_value smv
       JOIN template_field tf ON tf.field_id = smv.field_id
       JOIN field_option fo ON fo.option_id = smv.option_id
       WHERE smv.submission_id = ANY($1::int[])
         AND smv.field_id = ANY($2::int[])
       GROUP BY smv.submission_id, tf.field_id, tf.display_order
       ORDER BY smv.submission_id, tf.display_order`,
      [submissionIds, fieldIds]
    ),
  ]);

  return {
    singleValues: singleResult.rows,
    multiValues: multiResult.rows,
  };
}

function buildReportRows(submissions, fields, values) {
  const columnKeyByFieldId = new Map(fields.map((field) => [field.field_id, getFieldColumnKey(field)]));
  const rowsBySubmission = new Map();

  submissions.forEach((submission) => {
    const period = `${String(submission.period_month).padStart(2, '0')}/${submission.period_year}`;

    rowsBySubmission.set(submission.submission_id, {
      id: submission.submission_id,
      submission_id: submission.submission_id,
      template_name: submission.template_name,
      workshop_code: submission.workshop_code,
      workshop_name: submission.workshop_name,
      period,
      status: submission.status,
      submitted_at: submission.submitted_at,
    });
  });

  [...values.singleValues, ...values.multiValues].forEach((value) => {
    const row = rowsBySubmission.get(value.submission_id);
    const columnKey = columnKeyByFieldId.get(value.field_id);

    if (row && columnKey) {
      row[columnKey] = value.response_value;
    }
  });

  return submissions.map((submission) => {
    const row = rowsBySubmission.get(submission.submission_id);

    fields.forEach((field) => {
      const columnKey = getFieldColumnKey(field);
      if (row[columnKey] === undefined || row[columnKey] === null) {
        row[columnKey] = '';
      }
    });

    return row;
  });
}

export async function getTemplates(req, res, next) {
  try {
    const templates = await listTemplates(req.user);

    res.json({
      templates: templates.map((template) => ({
        template_id: template.template_id,
        template_name: template.template_name,
        status: template.status,
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function getTemplateFields(req, res, next) {
  try {
    const templateId = parseRequiredInt(req.params.templateId, 'templateId');
    const template = await getAccessibleTemplate(req.user, templateId);

    res.json({
      fields: template.fields,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTemplateWorkshops(req, res, next) {
  try {
    const templateId = parseRequiredInt(req.params.templateId, 'templateId');
    const template = await getAccessibleTemplate(req.user, templateId);
    const scope = buildOrgScope(req.user, 'o.org_id');
    const params = [...scope.params];
    const templateParam = nextParam(params, template.template_id);

    const result = await pool.query(
      `SELECT DISTINCT
         o.org_id,
         o.org_code,
         o.org_desc
       FROM organization o
       WHERE ${scope.clause}
         AND o.org_id IN (
           SELECT tt.target_org_id
           FROM template_target tt
           WHERE tt.template_id = ${templateParam}
             AND tt.is_active = TRUE
           UNION
           SELECT fs.submitted_by_org
           FROM form_submission fs
           WHERE fs.template_id = ${templateParam}
         )
       ORDER BY o.org_desc`,
      params
    );

    res.json({ workshops: result.rows });
  } catch (error) {
    next(error);
  }
}

export async function getReportData(req, res, next) {
  try {
    const templateId = parseRequiredInt(req.body?.templateId, 'templateId');
    const template = await getAccessibleTemplate(req.user, templateId);
    const reportFields = selectReportFields(template, req.body?.fields);
    const columns = buildColumns(reportFields);
    const submissions = await getSubmissionRows(req.user, template, req.body || {});
    const submissionIds = submissions.map((submission) => submission.submission_id);
    const values = await getReportValues(submissionIds, reportFields);
    const rows = buildReportRows(submissions, reportFields, values);

    res.json({
      columns,
      rows,
      data: rows,
    });
  } catch (error) {
    next(error);
  }
}

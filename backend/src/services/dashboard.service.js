import pool from '../config/db.js';
import { SUBMISSION_STATUS } from '../config/constants.js';
import { buildOrgScope } from './scope.service.js';

export async function getSummary(user) {
  const submissionScope = buildOrgScope(user, 'fs.submitted_by_org');
  const workshopScope = buildOrgScope(user, 'org_id');
  const templateScope = buildOrgScope(user, 'created_by_org');

  const [submissionCount, workshopCount, templateCount, statusCounts, byOrg] = await Promise.all([
    pool.query(`SELECT COUNT(*)::int AS count FROM form_submission fs WHERE ${submissionScope.clause}`, submissionScope.params),
    pool.query(`SELECT COUNT(*)::int AS count FROM organization WHERE org_type = 'WORKSHOP' AND ${workshopScope.clause}`, workshopScope.params),
    pool.query(`SELECT COUNT(*)::int AS count FROM dynamic_template WHERE ${templateScope.clause}`, templateScope.params),
    pool.query(
      `SELECT status, COUNT(*)::int AS count
       FROM form_submission fs
       WHERE ${submissionScope.clause}
       GROUP BY status`,
      submissionScope.params
    ),
    pool.query(
      `SELECT o.org_code, o.org_desc, COUNT(fs.submission_id)::int AS submissions
       FROM organization o
       LEFT JOIN form_submission fs ON fs.submitted_by_org = o.org_id
       WHERE ${workshopScope.clause}
       GROUP BY o.org_id, o.org_code, o.org_desc
       ORDER BY submissions DESC, o.org_code`,
      workshopScope.params
    ),
  ]);

  const statusMap = Object.fromEntries(statusCounts.rows.map((row) => [row.status, row.count]));

  return {
    templates: templateCount.rows[0].count,
    submissions: submissionCount.rows[0].count,
    workshops: workshopCount.rows[0].count,
    totalSubmissions: submissionCount.rows[0].count,
    pendingCount: Number(statusMap[SUBMISSION_STATUS.SUBMITTED] || 0),
    approvedCount: Number(statusMap[SUBMISSION_STATUS.APPROVED] || 0),
    rejectedCount: Number(statusMap[SUBMISSION_STATUS.REJECTED] || 0),
    statusCounts: statusCounts.rows,
    byOrg: byOrg.rows,
  };
}

export async function getSubmissionsByOrg(user) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const result = await pool.query(
    `SELECT o.org_code, COUNT(fs.submission_id)::int AS submissions
     FROM form_submission fs
     JOIN organization o ON o.org_id = fs.submitted_by_org
     WHERE ${scope.clause}
     GROUP BY o.org_code
     ORDER BY submissions DESC, o.org_code`,
    scope.params
  );

  return result.rows;
}

export async function getSubmissionsByMonth(user) {
  const scope = buildOrgScope(user, 'submitted_by_org');
  const result = await pool.query(
    `SELECT make_date(period_year, period_month, 1) AS month_date, COUNT(*)::int AS submissions
     FROM form_submission
     WHERE ${scope.clause}
       AND make_date(period_year, period_month, 1) >= date_trunc('month', CURRENT_DATE) - interval '11 months'
     GROUP BY month_date
     ORDER BY month_date`,
    scope.params
  );

  return result.rows.map((row) => ({ month: row.month_date.toISOString().slice(0, 7), submissions: row.submissions }));
}

export async function getCharts(user, filters = {}) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const values = [...scope.params];
  const conditions = [scope.clause, `tf.field_type = 'number'`];

  if (filters.templateId) {
    values.push(Number(filters.templateId));
    conditions.push(`dt.template_id = $${values.length}`);
  }

  if (filters.periodMonth) {
    values.push(Number(filters.periodMonth));
    conditions.push(`fs.period_month = $${values.length}`);
  }

  if (filters.periodYear) {
    values.push(Number(filters.periodYear));
    conditions.push(`fs.period_year = $${values.length}`);
  }

  const result = await pool.query(
    `SELECT
       o.org_code,
       dt.template_id,
       dt.template_name,
       tf.field_id,
       tf.field_label,
       fs.period_month,
       fs.period_year,
       COUNT(*)::int AS response_count,
       COALESCE(SUM(sv.response_value::numeric), 0) AS total_value,
       COALESCE(AVG(sv.response_value::numeric), 0) AS avg_value
     FROM submission_value sv
     JOIN form_submission fs ON fs.submission_id = sv.submission_id
     JOIN template_field tf ON tf.field_id = sv.field_id
     JOIN dynamic_template dt ON dt.template_id = fs.template_id
     JOIN organization o ON o.org_id = fs.submitted_by_org
     WHERE ${conditions.join(' AND ')}
     GROUP BY o.org_code, dt.template_id, dt.template_name, tf.field_id, tf.field_label, fs.period_month, fs.period_year
     ORDER BY fs.period_year DESC, fs.period_month DESC, o.org_code, tf.field_label`,
    values
  );

  return result.rows.map((row) => ({
    ...row,
    period: `${String(row.period_month).padStart(2, '0')}/${row.period_year}`,
  }));
}

export async function getFieldAggregate(user, templateId, fieldId) {
  const scope = buildOrgScope(user, 'fs.submitted_by_org');
  const result = await pool.query(
    `SELECT
       COALESCE(MIN(sv.response_value::numeric), 0) AS min_value,
       COALESCE(MAX(sv.response_value::numeric), 0) AS max_value,
       COALESCE(AVG(sv.response_value::numeric), 0) AS avg_value
     FROM submission_value sv
     JOIN form_submission fs ON fs.submission_id = sv.submission_id
     WHERE ${scope.clause}
       AND fs.template_id = $${scope.params.length + 1}
       AND sv.field_id = $${scope.params.length + 2}`,
    [...scope.params, templateId, fieldId]
  );

  return result.rows[0];
}

export async function listNumericFields(user) {
  const scope = buildOrgScope(user, 'dt.created_by_org');
  const result = await pool.query(
    `SELECT dt.template_id, dt.template_name, tf.field_id, tf.field_label
     FROM dynamic_template dt
     JOIN template_field tf ON tf.template_id = dt.template_id
     WHERE ${scope.clause} AND tf.field_type = 'number'
     ORDER BY dt.template_name, tf.display_order`,
    scope.params
  );

  return result.rows;
}

const db = require("../db");
const { getAccessibleOrgIds } = require("../utils/orgHierarchy");
const { sendSuccess, sendError } = require('../utils/response');

/**
 * GET SUBMISSIONS (DOMAIN-WISE)
 * RB → all
 * Zone → zone scope
 * Workshop → own submissions only
 */
const getSubmissions = async (req, res) => {
  try {
    const orgIds = await getAccessibleOrgIds(req.user);

    const result = await db.query(
      `
      SELECT *
      FROM form_submission
      WHERE submitted_by_org = ANY($1)
      ORDER BY created_at DESC
      `,
      [orgIds]
    );

    return sendSuccess(res, result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching submissions" });
  }
};

/**
 * CREATE SUBMISSION (WORKSHOP ONLY)
 */
const createSubmission = async (req, res) => {
  try {
    const { template_id, period_month, period_year, status = 'SUBMITTED' } = req.body;

    if (!template_id || !period_month || !period_year) {
      return sendError(
        res,
        'SUBMISSION_FIELDS_REQUIRED',
        'template_id, period_month, and period_year are required',
        400
      );
    }

    const result = await db.query(
      `
      INSERT INTO form_submission (
        template_id,
        submitted_by_org,
        submitted_by_user,
        period_month,
        period_year,
        status,
        submitted_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $7 = 'SUBMITTED' THEN CURRENT_TIMESTAMP ELSE NULL END)
      RETURNING *
      `,
      [
        template_id,
        req.user.orgId,
        req.user.userId,
        period_month,
        period_year,
        status,
        status,
      ]
    );

    return sendSuccess(res, result.rows[0]);
  } catch (err) {
    console.error(err);
    return sendError(res, 'SUBMISSION_CREATE_ERROR', 'Error creating submission', 500);
  }
};

module.exports = {
  getSubmissions,
  createSubmission,
};

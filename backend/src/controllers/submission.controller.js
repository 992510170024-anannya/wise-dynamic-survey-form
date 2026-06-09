const pool = require("../db");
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

    const result = await pool.query(
      `
      SELECT * 
      FROM FORM_SUBMISSION
      WHERE org_id = ANY($1)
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
    const { template_id, data } = req.body;

    const orgId = req.user.orgId;

    const result = await pool.query(
      `
      INSERT INTO FORM_SUBMISSION (
        template_id,
        org_id,
        status
      )
      VALUES ($1, $2, 'SUBMITTED')
      RETURNING *
      `,
      [template_id, orgId]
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
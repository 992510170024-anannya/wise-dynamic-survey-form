const pool = require("../db");
const { getAccessibleOrgIds } = require("../utils/orgHierarchy");
const { sendSuccess, sendError } = require('../utils/response');

/**
 * GET ALL TEMPLATES (DOMAIN-WISE)
 * RB → all templates
 * Zone → zone + workshop templates
 * Workshop → only assigned templates
 */
const getTemplates = async (req, res) => {
  try {
    const orgIds = await getAccessibleOrgIds(req.user);

    const result = await pool.query(
      `
      SELECT * 
      FROM DYNAMIC_TEMPLATE
      WHERE created_by_org = ANY($1)
      ORDER BY created_at DESC
      `,
      [orgIds]
    );

    return sendSuccess(res, result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching templates" });
  }
};

/**
 * CREATE TEMPLATE (RB / ZONE ONLY)
 */
const createTemplate = async (req, res) => {
  try {
    const { template_name, description } = req.body;

    const userOrgId = req.user.orgId;

    const result = await pool.query(
      `
      INSERT INTO DYNAMIC_TEMPLATE (
        created_by_org,
        template_name,
        description,
        status,
        version
      )
      VALUES ($1, $2, $3, 'DRAFT', 1)
      RETURNING *
      `,
      [userOrgId, template_name, description]
    );

    return sendSuccess(res, result.rows[0]);
  } catch (err) {
    console.error(err);
    return sendError(res, 'TEMPLATE_CREATE_ERROR', 'Error creating template', 500);
  }
};

module.exports = {
  getTemplates,
  createTemplate,
};
const db = require("../db");
const { getAccessibleOrgIds } = require("../utils/orgHierarchy");
const { sendSuccess, sendError } = require('../utils/response');
const { ROLES } = require('../config/constants');

/**
 * GET ALL TEMPLATES (DOMAIN-WISE)
 * RB → all templates
 * Zone → zone + workshop templates
 * Workshop → only assigned templates
 */
const getTemplates = async (req, res) => {
  try {
    const orgIds = await getAccessibleOrgIds(req.user);
    const isWorkshop = req.user.roleName === ROLES.WORKSHOP_USER;

    const result = isWorkshop
      ? await db.query(
          `
          SELECT DISTINCT dt.*
          FROM dynamic_template dt
          JOIN template_target tt ON tt.template_id = dt.template_id
          WHERE tt.target_org_id = $1
            AND tt.is_active = TRUE
          ORDER BY dt.created_at DESC
          `,
          [req.user.orgId]
        )
      : await db.query(
          `
          SELECT *
          FROM dynamic_template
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

    if (!template_name) {
      return sendError(res, 'TEMPLATE_NAME_REQUIRED', 'Template name is required', 400);
    }

    const result = await db.query(
      `
      INSERT INTO dynamic_template (
        created_by_org,
        created_by_user,
        template_name,
        description,
        status,
        version
      )
      VALUES ($1, $2, $3, $4, 'DRAFT', 1)
      RETURNING *
      `,
      [req.user.orgId, req.user.userId, template_name, description || null]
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

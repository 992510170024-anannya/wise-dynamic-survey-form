import pool from "../db.js";

/* ==========================
   GENERATE REPORT
========================== */
export const getReportData = async (req, res) => {
  try {const {
  templateId,
  fields = [],
  filters = {},
  workshopId
} = req.body;

    if (!templateId) {
      return res.status(400).json({
        message: "templateId is required"
      });
    }

let whereClause =
  "fs.template_id = $1";

const queryParams =
  [templateId];

let paramIndex = 2;

if (workshopId) {
  whereClause += `
    AND fs.submitted_by_org = $${paramIndex}
  `;

  queryParams.push(workshopId);

  paramIndex++;
}

Object.entries(filters).forEach(
  ([fieldKey, value]) => {

    if (
      value !== "" &&
      value !== null &&
      value !== undefined
    ) {

      whereClause += `
      AND EXISTS (
        SELECT 1
        FROM submission_value sv2
        JOIN template_field tf2
          ON sv2.field_id =
             tf2.field_id
        WHERE
          sv2.submission_id =
          fs.submission_id
          AND tf2.field_key =
              $${paramIndex}
          AND sv2.response_value =
              $${paramIndex + 1}
      )
      `;

      queryParams.push(
        fieldKey,
        value
      );

      paramIndex += 2;
    }
  }
);

const query = `
SELECT
  fs.submission_id,
  o.org_desc AS workshop_name,
  tf.field_key,
  tf.field_label,
  sv.response_value
FROM form_submission fs
JOIN organization o
  ON fs.submitted_by_org = o.org_id
JOIN submission_value sv
  ON fs.submission_id = sv.submission_id
JOIN template_field tf
  ON sv.field_id = tf.field_id
WHERE ${whereClause}
ORDER BY
  fs.submission_id,
  tf.display_order
`;
const result =
  await pool.query(
    query,
    queryParams
  );

    const reportData = {};

    result.rows.forEach((row) => {

      if (
        !reportData[row.submission_id]
      ) {
        reportData[row.submission_id] = {
        workshop_name: row.workshop_name
      };
      }

      reportData[row.submission_id][
      row.field_label
      ] = row.response_value;
    });

    let finalData =
      Object.values(reportData);

    if (fields.length > 0) {

      finalData =
        finalData.map((row) => {

          const filtered = {
          workshop_name:
          row.workshop_name
        };
        fields.forEach((field) => {

  const fieldInfo = result.rows.find(
    r => r.field_key === field
  );

  const label =
    fieldInfo?.field_label || field;

  filtered[label] =
    row[label];

});

          return filtered;
        });
    }

    res.status(200).json(
      finalData
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: error.message
    });

  }
};

/* ==========================
   GET TEMPLATE FIELDS
========================== */
export const getTemplateFields =
async (req, res) => {

  try {

    const { templateId } =
      req.params;

    const result =
      await pool.query(
        `
        SELECT
          field_id,
          field_key,
          field_label,
          field_type
        FROM template_field
        WHERE template_id = $1
        ORDER BY display_order
        `,
        [templateId]
      );

    res.status(200).json(
      result.rows
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: error.message
    });

  }
};

/* ==========================
   GET ALL TEMPLATES
========================== */
export const getTemplates =
async (req, res) => {

  try {

    const result =
      await pool.query(`
        SELECT
          template_id,
          template_name
        FROM dynamic_template
        ORDER BY template_name
      `);

    res.status(200).json(
      result.rows
    );

  } catch (error) {

    console.error(error);

    res.status(500).json({
      message: error.message
    });

  }
};

export const getTemplateWorkshops = async (req, res) => {
  try {
    const { templateId } = req.params;

    const result = await pool.query(
      `
      SELECT
        o.org_id,
        o.org_desc
      FROM template_target tt
      JOIN organization o
        ON tt.target_org_id = o.org_id
      WHERE tt.template_id = $1
      ORDER BY o.org_desc
      `,
      [templateId]
    );

    res.status(200).json(result.rows);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      message: error.message
    });
  }
};
import pool from '../config/db.js';
import { FIELD_TYPES, ROLE_LEVELS, TEMPLATE_STATUS } from '../config/constants.js';
import { createError } from '../utils/errors.js';
import { buildOrgScope } from './scope.service.js';

function hydrateTemplate(template, fields, options, targets) {
  return {
    ...template,
    fields: fields.map((field) => ({
      ...field,
      options: options.filter((option) => option.field_id === field.field_id),
    })),
    targets,
  };
}

export async function getTemplateById(templateId) {
  const templateResult = await pool.query('SELECT * FROM dynamic_template WHERE template_id = $1', [templateId]);
  const template = templateResult.rows[0];

  if (!template) {
    return null;
  }

  const fieldsResult = await pool.query(
    'SELECT * FROM template_field WHERE template_id = $1 ORDER BY display_order, field_id',
    [templateId]
  );
  const fieldIds = fieldsResult.rows.map((field) => field.field_id);
  const optionsResult = fieldIds.length
    ? await pool.query(
        'SELECT * FROM field_option WHERE field_id = ANY($1::int[]) ORDER BY field_id, display_order, option_id',
        [fieldIds]
      )
    : { rows: [] };
  const targetsResult = await pool.query(
    `SELECT tt.*, o.org_code, o.org_desc, o.org_type
     FROM template_target tt
     JOIN organization o ON o.org_id = tt.target_org_id
     WHERE tt.template_id = $1
     ORDER BY o.org_code`,
    [templateId]
  );

  return hydrateTemplate(template, fieldsResult.rows, optionsResult.rows, targetsResult.rows);
}

export function assertTemplateManageAccess(user, template) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    return;
  }

  if (template.created_by_org !== user.orgId && template.created_by_user !== user.userId) {
    throw createError(403, 'FORBIDDEN', 'You do not have access to manage this template.');
  }
}

export async function assertTemplateReadAccess(user, template) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    return;
  }

  const scope = buildOrgScope(user, 'org_id');
  const result = await pool.query(
    `SELECT 1
     FROM organization
     WHERE ${scope.clause}
       AND org_id IN (
         SELECT created_by_org FROM dynamic_template WHERE template_id = $${scope.params.length + 1}
         UNION
         SELECT target_org_id FROM template_target WHERE template_id = $${scope.params.length + 1} AND is_active = TRUE
       )
     LIMIT 1`,
    [...scope.params, template.template_id]
  );

  if (result.rowCount === 0 && !(user.roleLevel === ROLE_LEVELS.WS && template.targets.some((target) => target.target_org_id === user.orgId && target.is_active))) {
    throw createError(403, 'FORBIDDEN', 'You do not have access to this template.');
  }
}

export async function listTemplates(user) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    const result = await pool.query(
      `SELECT DISTINCT dt.*
       FROM dynamic_template dt
       LEFT JOIN template_target tt ON tt.template_id = dt.template_id
       ORDER BY dt.updated_at DESC, dt.template_id DESC`
    );

    return result.rows;
  }

  if (user.roleLevel === ROLE_LEVELS.WS) {
    const result = await pool.query(
      `SELECT DISTINCT dt.*
       FROM dynamic_template dt
       JOIN template_target tt ON tt.template_id = dt.template_id
       WHERE tt.target_org_id = $1
         AND tt.is_active = TRUE
       ORDER BY dt.updated_at DESC, dt.template_id DESC`,
      [user.orgId]
    );

    return result.rows;
  }

  const result = await pool.query(
    `WITH RECURSIVE subtree AS (
       SELECT org_id FROM organization WHERE org_id = $1
       UNION ALL
       SELECT o.org_id FROM organization o
       JOIN subtree s ON o.parent_org_id = s.org_id
     )
     SELECT DISTINCT dt.*
     FROM dynamic_template dt
     LEFT JOIN template_target tt ON tt.template_id = dt.template_id
     WHERE dt.created_by_org IN (SELECT org_id FROM subtree)
        OR tt.target_org_id IN (SELECT org_id FROM subtree)
     ORDER BY dt.updated_at DESC, dt.template_id DESC`,
    [user.orgId]
  );

  return result.rows;
}

async function replaceTemplateFields(client, templateId, fields) {
  await client.query('DELETE FROM template_field WHERE template_id = $1', [templateId]);

  for (let index = 0; index < fields.length; index += 1) {
    const field = fields[index];
    const fieldResult = await client.query(
      `INSERT INTO template_field (
         template_id, display_order, field_label, field_key, field_type,
         is_required, help_text, default_value, validation_rules, updated_at
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       RETURNING *`,
      [
        templateId,
        field.display_order || index + 1,
        field.field_label,
        field.field_key,
        String(field.field_type || FIELD_TYPES.TEXT).toLowerCase(),
        field.is_required || false,
        field.help_text || null,
        field.default_value || null,
        field.validation_rules || null,
      ]
    );

    const insertedField = fieldResult.rows[0];
    const options = Array.isArray(field.options) ? field.options : [];

    for (let optionIndex = 0; optionIndex < options.length; optionIndex += 1) {
      const option = options[optionIndex];
      await client.query(
        `INSERT INTO field_option (field_id, option_label, option_value, display_order)
         VALUES ($1, $2, $3, $4)`,
        [insertedField.field_id, option.option_label, option.option_value, option.display_order || optionIndex + 1]
      );
    }
  }
}

export async function createTemplate(user, data) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const templateResult = await client.query(
      `INSERT INTO dynamic_template (
         created_by_org, created_by_user, template_name, description, status, version, updated_at
       ) VALUES ($1, $2, $3, $4, $5, 1, NOW())
       RETURNING *`,
      [user.orgId, user.userId, data.template_name, data.description || null, TEMPLATE_STATUS.DRAFT]
    );

    if (Array.isArray(data.fields) && data.fields.length > 0) {
      await replaceTemplateFields(client, templateResult.rows[0].template_id, data.fields);
    }

    await client.query('COMMIT');
    return getTemplateById(templateResult.rows[0].template_id);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function updateTemplate(user, templateId, data) {
  const existing = await getTemplateById(templateId);

  if (!existing) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  assertTemplateManageAccess(user, existing);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await client.query(
      `UPDATE dynamic_template
       SET template_name = $1,
           description = $2,
           updated_at = NOW(),
           version = version + 1
       WHERE template_id = $3`,
      [data.template_name, data.description || null, templateId]
    );

    if (Array.isArray(data.fields)) {
      await replaceTemplateFields(client, templateId, data.fields);
    }

    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return {
    previous: existing,
    current: await getTemplateById(templateId),
  };
}

export async function deleteTemplate(user, templateId) {
  const existing = await getTemplateById(templateId);

  if (!existing) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  assertTemplateManageAccess(user, existing);
  await pool.query('DELETE FROM dynamic_template WHERE template_id = $1', [templateId]);
  return existing;
}

export async function publishTemplate(user, templateId) {
  const existing = await getTemplateById(templateId);

  if (!existing) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  assertTemplateManageAccess(user, existing);

  await pool.query(
    `UPDATE dynamic_template
     SET status = $1, published_at = NOW(), updated_at = NOW()
     WHERE template_id = $2`,
    [TEMPLATE_STATUS.PUBLISHED, templateId]
  );

  return {
    previous: existing,
    current: await getTemplateById(templateId),
  };
}

export async function addField(user, templateId, field) {
  const template = await getTemplateById(templateId);
  if (!template) throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  assertTemplateManageAccess(user, template);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await replaceTemplateFields(client, templateId, [...template.fields, field].map((item, index) => ({ ...item, display_order: index + 1 })));
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return { previous: template, current: await getTemplateById(templateId) };
}

export async function updateField(user, templateId, fieldId, field) {
  const template = await getTemplateById(templateId);
  if (!template) throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  assertTemplateManageAccess(user, template);

  const fields = template.fields.map((item) => (item.field_id === fieldId ? { ...item, ...field } : item));
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    await replaceTemplateFields(client, templateId, fields.map((item, index) => ({ ...item, display_order: index + 1 })));
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return { previous: template, current: await getTemplateById(templateId) };
}

export async function deleteField(user, templateId, fieldId) {
  const template = await getTemplateById(templateId);
  if (!template) throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  assertTemplateManageAccess(user, template);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await replaceTemplateFields(
      client,
      templateId,
      template.fields.filter((item) => item.field_id !== fieldId).map((item, index) => ({ ...item, display_order: index + 1 }))
    );
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }

  return { previous: template, current: await getTemplateById(templateId) };
}

export async function assignTargets(user, templateId, payload) {
  const template = await getTemplateById(templateId);
  if (!template) throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  assertTemplateManageAccess(user, template);

  const orgIds = Array.isArray(payload.target_org_ids)
    ? payload.target_org_ids
    : payload.target_org_id
      ? [payload.target_org_id]
      : [];

  if (payload.replace_existing) {
    if (orgIds.length > 0) {
      await pool.query(
        `UPDATE template_target
         SET is_active = FALSE
         WHERE template_id = $1 AND target_org_id <> ALL($2::int[])`,
        [templateId, orgIds]
      );
    } else {
      await pool.query('UPDATE template_target SET is_active = FALSE WHERE template_id = $1', [templateId]);
    }
  }

  for (const orgId of orgIds) {
    await pool.query(
      `INSERT INTO template_target (template_id, target_org_id, valid_from, valid_to, is_active)
       VALUES ($1, $2, COALESCE($3, CURRENT_DATE), $4, TRUE)
       ON CONFLICT (template_id, target_org_id)
       DO UPDATE SET valid_from = COALESCE(EXCLUDED.valid_from, template_target.valid_from), valid_to = EXCLUDED.valid_to, is_active = TRUE`,
      [templateId, orgId, payload.valid_from || null, payload.valid_to || null]
    );
  }

  return { previous: template, current: await getTemplateById(templateId) };
}

export async function deleteTarget(user, templateId, targetId) {
  const template = await getTemplateById(templateId);
  if (!template) throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  assertTemplateManageAccess(user, template);

  await pool.query('DELETE FROM template_target WHERE target_id = $1 AND template_id = $2', [targetId, templateId]);
  return { previous: template, current: await getTemplateById(templateId) };
}


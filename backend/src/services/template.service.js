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
    `SELECT tt.*, o.org_code, o.org_desc, o.org_type, o.parent_org_id, parent.org_code AS parent_org_code
     FROM template_target tt
     JOIN organization o ON o.org_id = tt.target_org_id
     LEFT JOIN organization parent ON parent.org_id = o.parent_org_id
     WHERE tt.template_id = $1
       AND tt.is_active = TRUE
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

  const usedKeys = new Set();

  function normalizeFieldType(fieldType) {
    const value = String(fieldType || FIELD_TYPES.TEXT).toLowerCase();

    if (value === 'dropdown') return 'select';
    if (value === 'multiselect') return 'multi_select';
    return value;
  }

  function buildFieldKey(field, index) {
    const source = field.field_key || field.field_label || `field_${index + 1}`;
    const baseKey = String(source)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 80) || `field_${index + 1}`;

    let nextKey = baseKey;
    let suffix = 2;

    while (usedKeys.has(nextKey)) {
      nextKey = `${baseKey}_${suffix}`;
      suffix += 1;
    }

    usedKeys.add(nextKey);
    return nextKey;
  }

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
        buildFieldKey(field, index),
        normalizeFieldType(field.field_type),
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

  if (!existing.targets.some((target) => target.is_active)) {
    throw createError(400, 'NO_TEMPLATE_TARGETS', 'Assign this form to at least one workshop before publishing.');
  }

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

function uniquePositiveIds(values) {
  if (!Array.isArray(values)) {
    return [];
  }

  return [...new Set(values.map((value) => Number(value)).filter((value) => Number.isInteger(value) && value > 0))];
}

function buildScopedOrgPredicate(user, alias, startParam = 1) {
  if (user.roleLevel === ROLE_LEVELS.RB) {
    return { clause: '1=1', params: [], nextParam: startParam };
  }

  if (user.roleLevel === ROLE_LEVELS.NR) {
    return {
      clause: `${alias}.org_id IN (
        WITH RECURSIVE user_scope AS (
          SELECT org_id FROM organization WHERE org_id = $${startParam}
          UNION ALL
          SELECT child.org_id FROM organization child
          JOIN user_scope parent ON child.parent_org_id = parent.org_id
        )
        SELECT org_id FROM user_scope
      )`,
      params: [user.orgId],
      nextParam: startParam + 1,
    };
  }

  return { clause: `${alias}.org_id = $${startParam}`, params: [user.orgId], nextParam: startParam + 1 };
}

async function resolveTemplateTargetOrgIds(user, payload) {
  const targetScope = payload.target_scope || payload.scope || 'WORKSHOP';
  const workshopIds = uniquePositiveIds(payload.target_org_ids || (payload.target_org_id ? [payload.target_org_id] : []));
  const zoneIds = uniquePositiveIds(payload.target_zone_ids || (payload.target_zone_id ? [payload.target_zone_id] : []));
  const scoped = buildScopedOrgPredicate(user, 'o');

  if (targetScope === 'ALL_ZONES' || targetScope === 'ALL_WORKSHOPS') {
    const result = await pool.query(
      `SELECT o.org_id
       FROM organization o
       WHERE o.org_type = 'WORKSHOP'
         AND o.is_active = TRUE
         AND ${scoped.clause}
       ORDER BY o.org_code`,
      scoped.params
    );

    if (result.rows.length === 0) {
      throw createError(400, 'NO_WORKSHOPS_IN_SCOPE', 'No active workshops are available in your scope.');
    }

    return result.rows.map((row) => row.org_id);
  }

  if (targetScope === 'ZONE') {
    if (zoneIds.length === 0) {
      throw createError(400, 'TARGET_ZONE_REQUIRED', 'Select at least one zone before assigning this form.');
    }

    const scopedZone = buildScopedOrgPredicate(user, 'z', 2);
    const result = await pool.query(
      `WITH RECURSIVE selected_zones AS (
         SELECT z.org_id
         FROM organization z
         WHERE z.org_type = 'ZONE'
           AND z.is_active = TRUE
           AND z.org_id = ANY($1::int[])
           AND ${scopedZone.clause}
       ),
       zone_tree AS (
         SELECT o.*
         FROM organization o
         JOIN selected_zones z ON z.org_id = o.org_id
         UNION ALL
         SELECT child.*
         FROM organization child
         JOIN zone_tree parent ON child.parent_org_id = parent.org_id
       )
       SELECT org_id
       FROM zone_tree
       WHERE org_type = 'WORKSHOP'
         AND is_active = TRUE
       ORDER BY org_code`,
      [zoneIds, ...scopedZone.params]
    );

    if (result.rows.length === 0) {
      throw createError(400, 'NO_WORKSHOPS_IN_ZONE', 'The selected zone has no active workshops available in your scope.');
    }

    return result.rows.map((row) => row.org_id);
  }

  if (workshopIds.length === 0) {
    throw createError(400, 'TARGET_WORKSHOP_REQUIRED', 'Select at least one workshop before assigning this form.');
  }

  const result = await pool.query(
    `SELECT o.org_id
     FROM organization o
     WHERE o.org_type = 'WORKSHOP'
       AND o.is_active = TRUE
       AND o.org_id = ANY($${scoped.nextParam}::int[])
       AND ${scoped.clause}
     ORDER BY o.org_code`,
    [...scoped.params, workshopIds]
  );

  if (result.rows.length !== workshopIds.length) {
    throw createError(400, 'INVALID_TARGET_WORKSHOP', 'One or more selected workshops are outside your scope or inactive.');
  }

  return result.rows.map((row) => row.org_id);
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

  const orgIds = await resolveTemplateTargetOrgIds(user, payload);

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


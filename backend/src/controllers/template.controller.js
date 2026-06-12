import { AUDIT_ACTIONS } from '../config/constants.js';
import {
  addField,
  assignTargets,
  assertTemplateReadAccess,
  deleteField,
  deleteTarget,
  deleteTemplate,
  getTemplateById,
  listTemplates,
  publishTemplate,
  updateField,
  updateTemplate,
  createTemplate,
} from '../services/template.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createError } from '../utils/errors.js';

/**
 * Creates a standard template audit payload.
 * @param {string} actionType Audit action.
 * @param {object} result Service result payload.
 * @returns {object}
 */
function buildTemplateAudit(actionType, result) {
  return {
    actionType,
    entityType: 'dynamic_template',
    entityId: result.current?.template_id || result.template_id || null,
    oldValue: result.previous || null,
    newValue: result.current || result,
  };
}

/**
 * Lists templates visible to the current user.
 */
export const listTemplatesHandler = asyncHandler(async (req, res) => {
  const templates = await listTemplates(req.user);
  res.json({ templates });
});

/**
 * Retrieves one template with fields, options, and targets.
 */
export const getTemplate = asyncHandler(async (req, res) => {
  const template = await getTemplateById(Number(req.params.id));

  if (!template) {
    throw createError(404, 'TEMPLATE_NOT_FOUND', 'Template not found.');
  }

  await assertTemplateReadAccess(req.user, template);
  res.json({ template });
});

/**
 * Creates a new draft template.
 */
export const createTemplateHandler = asyncHandler(async (req, res) => {
  const template = await createTemplate(req.user, req.body);
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.CREATE, template);
  res.status(201).json({ template });
});

/**
 * Updates an existing template.
 */
export const updateTemplateHandler = asyncHandler(async (req, res) => {
  const result = await updateTemplate(req.user, Number(req.params.id), req.body);
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.json({ template: result.current });
});

/**
 * Deletes a template.
 */
export const deleteTemplateHandler = asyncHandler(async (req, res) => {
  const deleted = await deleteTemplate(req.user, Number(req.params.id));
  req.audit = {
    actionType: AUDIT_ACTIONS.DELETE,
    entityType: 'dynamic_template',
    entityId: deleted.template_id,
    oldValue: deleted,
  };
  res.json({ success: true });
});

/**
 * Publishes a template.
 */
export const publishTemplateHandler = asyncHandler(async (req, res) => {
  const result = await publishTemplate(req.user, Number(req.params.id));
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.json({ template: result.current });
});

/**
 * Adds a field to a template.
 */
export const addFieldHandler = asyncHandler(async (req, res) => {
  const result = await addField(req.user, Number(req.params.id), req.body);
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.status(201).json({ field: result.current.fields[result.current.fields.length - 1], fields: result.current.fields });
});

/**
 * Updates a template field.
 */
export const updateFieldHandler = asyncHandler(async (req, res) => {
  const result = await updateField(req.user, Number(req.params.id), Number(req.params.fieldId), req.body);
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  const field = result.current.fields.find((item) => item.field_id === Number(req.params.fieldId));
  res.json({ field, fields: result.current.fields });
});

/**
 * Deletes a template field.
 */
export const deleteFieldHandler = asyncHandler(async (req, res) => {
  const result = await deleteField(req.user, Number(req.params.id), Number(req.params.fieldId));
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.json({ fields: result.current.fields });
});

/**
 * Assigns one or more targets to a template.
 */
export const addTargetsHandler = asyncHandler(async (req, res) => {
  const result = await assignTargets(req.user, Number(req.params.id), req.body);
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.status(201).json({ targets: result.current.targets, template: result.current });
});

/**
 * Removes a target assignment from a template.
 */
export const deleteTargetHandler = asyncHandler(async (req, res) => {
  const result = await deleteTarget(req.user, Number(req.params.id), Number(req.params.targetId));
  req.audit = buildTemplateAudit(AUDIT_ACTIONS.UPDATE, result);
  res.json({ targets: result.current.targets, template: result.current });
});

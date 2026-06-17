import express from 'express';
import { ROLE_LEVELS } from '../config/constants.js';
import { requireRoleMin } from '../middleware/auth.js';
import {
  addFieldHandler,
  addTargetsHandler,
  createTemplateHandler,
  deleteFieldHandler,
  deleteTargetHandler,
  deleteTemplateHandler,
  getTemplate,
  listTemplatesHandler,
  publishTemplateHandler,
  updateFieldHandler,
  updateTemplateHandler,
} from '../controllers/template.controller.js';

const router = express.Router();

router.get('/', listTemplatesHandler);
router.post('/', requireRoleMin(ROLE_LEVELS.NR), createTemplateHandler);
router.get('/:id', getTemplate);
router.put('/:id', requireRoleMin(ROLE_LEVELS.NR), updateTemplateHandler);
router.delete('/:id', requireRoleMin(ROLE_LEVELS.NR), deleteTemplateHandler);
router.patch('/:id/publish', requireRoleMin(ROLE_LEVELS.NR), publishTemplateHandler);
router.post('/:id/fields', requireRoleMin(ROLE_LEVELS.NR), addFieldHandler);
router.put('/:id/fields/:fieldId', requireRoleMin(ROLE_LEVELS.NR), updateFieldHandler);
router.delete('/:id/fields/:fieldId', requireRoleMin(ROLE_LEVELS.NR), deleteFieldHandler);
router.post('/:id/targets', requireRoleMin(ROLE_LEVELS.NR), addTargetsHandler);
router.delete('/:id/targets/:targetId', requireRoleMin(ROLE_LEVELS.NR), deleteTargetHandler);

export default router;

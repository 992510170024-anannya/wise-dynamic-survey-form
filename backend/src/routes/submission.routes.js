import express from 'express';
import { ROLE_LEVELS } from '../config/constants.js';
import { requireRole, requireRoleMin } from '../middleware/auth.js';
import {
  createSubmissionHandler,
  getSubmissionHandler,
  listAssignedTemplatesHandler,
  listSubmissionsHandler,
  reviewSubmissionHandler,
} from '../controllers/submission.controller.js';

const router = express.Router();

router.get('/assigned', requireRole(ROLE_LEVELS.WS), listAssignedTemplatesHandler);
router.get('/', listSubmissionsHandler);
router.post('/', requireRole(ROLE_LEVELS.WS), createSubmissionHandler);
router.get('/:id', getSubmissionHandler);
router.put('/:id/review', requireRoleMin(ROLE_LEVELS.NR), reviewSubmissionHandler);

export default router;

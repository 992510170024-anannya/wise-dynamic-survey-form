import express from 'express';
import { createOrg, listOrgChildren, listOrgs, updateOrg } from '../controllers/org.controller.js';
import { ROLE_LEVELS } from '../config/constants.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', listOrgs);
router.post('/', requireRole(ROLE_LEVELS.RB), createOrg);
router.put('/:id', requireRole(ROLE_LEVELS.RB), updateOrg);
router.get('/:id/children', listOrgChildren);

export default router;

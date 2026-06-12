import express from 'express';
import { charts, fieldAggregate, numericFields, submissionsByMonth, submissionsByOrg, summary } from '../controllers/dashboard.controller.js';

const router = express.Router();

router.get('/summary', summary);
router.get('/charts', charts);
router.get('/submissions-by-org', submissionsByOrg);
router.get('/submissions-by-month', submissionsByMonth);
router.get('/numeric-fields', numericFields);
router.get('/field-aggregate/:templateId/:fieldId', fieldAggregate);

export default router;

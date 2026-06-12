import {
  getCharts,
  getFieldAggregate,
  getSubmissionsByMonth,
  getSubmissionsByOrg,
  getSummary,
  listNumericFields,
} from '../services/dashboard.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const summary = asyncHandler(async (req, res) => {
  const data = await getSummary(req.user);
  res.json({ data });
});

export const charts = asyncHandler(async (req, res) => {
  const data = await getCharts(req.user, req.query);
  res.json({ data });
});

export const submissionsByOrg = asyncHandler(async (req, res) => {
  const data = await getSubmissionsByOrg(req.user);
  res.json({ data });
});

export const submissionsByMonth = asyncHandler(async (req, res) => {
  const data = await getSubmissionsByMonth(req.user);
  res.json({ data });
});

export const fieldAggregate = asyncHandler(async (req, res) => {
  const data = await getFieldAggregate(req.user, Number(req.params.templateId), Number(req.params.fieldId));
  res.json({ data });
});

export const numericFields = asyncHandler(async (req, res) => {
  const data = await listNumericFields(req.user);
  res.json({ data });
});

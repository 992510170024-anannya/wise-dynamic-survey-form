import express from "express";
import { getChartSuggestions } from "../services/aiAnalytics.service.js";
import {
  getReportData,
  getTemplateFields,
  getTemplates,
  getTemplateWorkshops
} from "../services/report.service.js";

const router = express.Router();

/*
 * Get all templates
 * GET /api/reports/templates
 */
router.get(
  "/templates",
  getTemplates
);

/*
 * Get fields of selected template
 * GET /api/reports/template/:templateId/fields
 */
router.get(
  "/template/:templateId/fields",
  getTemplateFields
);

router.get(
  "/template/:templateId/workshops",
  getTemplateWorkshops
);

router.post(
  "/generate",
  getReportData
);

router.post(
  "/chart-suggestions",
  getChartSuggestions
);

export default router;
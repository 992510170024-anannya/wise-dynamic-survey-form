import express from "express";
import {
  getReportData,
  getTemplateFields,
  getTemplates,
  getTemplateWorkshops
} from "../services/report.service.js";
console.log("REPORT ROUTES LOADED");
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

export default router;


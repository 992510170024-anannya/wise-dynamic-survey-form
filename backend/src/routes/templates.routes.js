const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const requireRole = require("../middleware/rbac");
const { ROLES } = require("../config/constants");
const {
  getTemplates,
  createTemplate,
} = require("../controllers/template.controller");

router.get("/", auth, getTemplates);
router.post("/", auth, requireRole([ROLES.RB_ADMIN, ROLES.ZONE_OFFICER]), createTemplate);

module.exports = router;

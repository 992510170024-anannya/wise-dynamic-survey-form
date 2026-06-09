const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const rbac = require("../middleware/rbac");
const {
  getTemplates,
  createTemplate,
} = require("../controllers/template.controller");

router.get("/", auth, getTemplates);
router.post("/", auth, rbac("template", "create"), createTemplate);

module.exports = router;

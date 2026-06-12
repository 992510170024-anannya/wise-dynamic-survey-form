// routes/templates.routes.js

const express = require("express");
const router = express.Router();

const templateController =
  require("../controllers/template.controller");

const verifyToken =
  require("../middleware/auth");

router.get(
  "/",
  verifyToken,
  templateController.getTemplates
);

module.exports = router;
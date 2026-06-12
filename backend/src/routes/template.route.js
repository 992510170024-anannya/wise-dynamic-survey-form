const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");

const {
  getTemplates,
} = require("../controllers/template.controller");

router.get("/", auth, getTemplates);

module.exports = router;
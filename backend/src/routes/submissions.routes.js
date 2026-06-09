const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const requireRole = require("../middleware/rbac");
const { ROLES } = require("../config/constants");
const {
  getSubmissions,
  createSubmission,
} = require("../controllers/submission.controller");

router.get("/", auth, getSubmissions);
router.post("/", auth, requireRole([ROLES.WORKSHOP_USER]), createSubmission);

module.exports = router;

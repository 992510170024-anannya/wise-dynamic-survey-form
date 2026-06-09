const express = require("express");
const router = express.Router();

const auth = require("../middleware/auth");
const rbac = require("../middleware/rbac");
const {
  getSubmissions,
  createSubmission,
} = require("../controllers/submission.controller");

router.get("/", auth, getSubmissions);
router.post("/", auth, rbac("submission", "create"), createSubmission);

module.exports = router;

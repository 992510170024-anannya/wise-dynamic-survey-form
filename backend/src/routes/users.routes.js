const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const { getUsers } = require('../controllers/user.controller');
const { ROLES } = require('../config/constants');

router.get('/', auth, requireRole([ROLES.RB_ADMIN]), getUsers);

module.exports = router;

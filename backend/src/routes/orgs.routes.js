const express = require('express');
const router = express.Router();

const auth = require('../middleware/auth');
const { getOrgs } = require('../controllers/org.controller');

router.get('/', auth, getOrgs);

module.exports = router;

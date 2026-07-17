/*const express = require("express");
const router = express.Router();

const {
  login,
  refresh,
  logout,
} = require("../controllers/auth.controller");

router.post("/login", login);
router.post("/refresh", refresh);
router.post("/logout", logout);

module.exports = router;*/

import express from 'express';
import { changePassword, login, refresh, logout } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.post('/login', login);
router.post('/refresh', refresh);
router.post('/logout', logout);
router.post('/change-password', requireAuth, changePassword);

export default router;

const bcrypt = require("bcrypt");
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } =
  require("../utils/jwt");
const { sendSuccess, sendError } = require('../utils/response');
const { REFRESH_COOKIE_NAME } = require('../config/constants');
const db = require('../db');

const userSelect = `
  SELECT
    ua.user_id,
    ua.username,
    ua.full_name,
    ua.email,
    ua.password_hash,
    ua.org_id,
    ua.role_id,
    ua.is_active,
    r.role_name,
    r.role_level,
    o.org_code,
    o.org_type,
    o.org_desc
  FROM user_account ua
  JOIN role r ON r.role_id = ua.role_id
  JOIN organization o ON o.org_id = ua.org_id
`;

const findUserByUsername = async (username) => {
  const result = await db.query(`${userSelect} WHERE ua.username = $1 LIMIT 1`, [username]);
  return result.rows[0];
};

const findUserById = async (userId) => {
  const result = await db.query(`${userSelect} WHERE ua.user_id = $1 LIMIT 1`, [userId]);
  return result.rows[0];
};

const toUserPayload = (user) => ({
  userId: user.user_id,
  username: user.username,
  fullName: user.full_name,
  email: user.email,
  roleId: user.role_id,
  roleName: user.role_name,
  roleLevel: user.role_level,
  orgId: user.org_id,
  orgCode: user.org_code,
  orgType: user.org_type,
  orgDesc: user.org_desc,
});

const refreshCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

// LOGIN
const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return sendError(res, 'MISSING_CREDENTIALS', 'Username and password are required', 400);
    }

    const user = await findUserByUsername(username);
    if (!user || !user.is_active) {
      return sendError(res, 'INVALID_CREDENTIALS', 'Invalid credentials', 401);
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return sendError(res, 'INVALID_CREDENTIALS', 'Invalid credentials', 401);

    const payload = toUserPayload(user);
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions);
    return sendSuccess(res, { accessToken, user: payload });
  } catch (err) {
    console.error('login error', err);
    return sendError(res, 'LOGIN_ERROR', 'Error during login', 500);
  }
};

// REFRESH TOKEN
const refresh = async (req, res) => {
  const token = req.cookies && req.cookies[REFRESH_COOKIE_NAME];

  if (!token) return sendError(res, 'NO_REFRESH_TOKEN', 'No refresh token found', 401);

  try {
    const decoded = verifyRefreshToken(token);
    const user = await findUserById(decoded.userId || decoded.user_id);

    if (!user || !user.is_active) {
      return sendError(res, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token', 403);
    }

    const payload = toUserPayload(user);
    const accessToken = generateAccessToken(payload);
    return sendSuccess(res, { accessToken, user: payload });
  } catch {
    return sendError(res, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token', 403);
  }
};

// LOGOUT
const logout = (req, res) => {
  res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieOptions);
  return sendSuccess(res, { message: 'Logged out successfully' });
};

module.exports = { login, refresh, logout };

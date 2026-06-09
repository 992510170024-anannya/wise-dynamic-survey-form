const bcrypt = require("bcrypt");
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } =
  require("../utils/jwt");
const { sendSuccess, sendError } = require('../utils/response');

// Dummy DB function (replace with real pg query later)
const users = [
  {
    user_id: 1,
    username: "admin",
    password_hash: bcrypt.hashSync("admin123", 10),
    role_id: 1,
    role_name: "RB_ADMIN",
    role_level: "RB",
    org_id: 1,
  },
];

// LOGIN
const login = async (req, res) => {
  const { username, password } = req.body;

  const user = users.find((u) => u.username === username);
  if (!user) return sendError(res, 'INVALID_CREDENTIALS', 'Invalid credentials', 401);

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return sendError(res, 'INVALID_CREDENTIALS', 'Invalid credentials', 401);

  const payload = {
    userId: user.user_id,
    username: user.username,
    roleId: user.role_id,
    roleName: user.role_name,
    roleLevel: user.role_level,
    orgId: user.org_id,
  };

  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };

  res.cookie('refreshToken', refreshToken, cookieOpts);
  return sendSuccess(res, { accessToken });
};

// REFRESH TOKEN
const refresh = (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) return sendError(res, 'NO_REFRESH_TOKEN', 'No refresh token found', 401);

  try {
    const decoded = verifyRefreshToken(token);

    const accessToken = generateAccessToken(decoded);
    return sendSuccess(res, { accessToken });
  } catch (err) {
    return res.status(403).json({ message: "Invalid refresh token" });
  }
};

// LOGOUT
const logout = (req, res) => {
  res.clearCookie('refreshToken');
  return sendSuccess(res, { message: 'Logged out successfully' });
};

module.exports = { login, refresh, logout };
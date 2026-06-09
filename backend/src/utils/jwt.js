const jwt = require('jsonwebtoken');
const { TOKEN_EXPIRY } = require('../config/constants');

const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || process.env.ACCESS_SECRET || 'dev_access_secret_change_me';
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || process.env.REFRESH_SECRET || 'dev_refresh_secret_change_me';

const generateAccessToken = (user) => {
  return jwt.sign(user, ACCESS_SECRET, { expiresIn: TOKEN_EXPIRY.ACCESS });
};

const generateRefreshToken = (user) => {
  return jwt.sign(user, REFRESH_SECRET, { expiresIn: TOKEN_EXPIRY.REFRESH });
};

const verifyAccessToken = (token) => jwt.verify(token, ACCESS_SECRET);
const verifyRefreshToken = (token) => jwt.verify(token, REFRESH_SECRET);

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};

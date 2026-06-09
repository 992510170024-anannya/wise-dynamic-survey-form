const { verifyAccessToken } = require('../utils/jwt');
const { sendError } = require('../utils/response');

const auth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) return sendError(res, 'NO_TOKEN', 'No token provided', 401);

  const parts = header.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer')
    return sendError(res, 'INVALID_TOKEN_FORMAT', 'Invalid authorization format', 401);

  const token = parts[1];
  try {
    const decoded = verifyAccessToken(token);
    req.user = {
      userId: decoded.userId || decoded.user_id,
      username: decoded.username,
      fullName: decoded.fullName || decoded.full_name,
      roleName: decoded.roleName || decoded.role_name,
      roleId: decoded.roleId || decoded.role_id,
      roleLevel: decoded.roleLevel || decoded.role_level,
      orgId: decoded.orgId || decoded.org_id,
      orgCode: decoded.orgCode || decoded.org_code,
      orgType: decoded.orgType || decoded.org_type,
    };
    next();
  } catch {
    return sendError(res, 'INVALID_TOKEN', 'Invalid or expired token', 401);
  }
};

module.exports = auth;

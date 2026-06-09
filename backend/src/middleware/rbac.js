const { sendError } = require('../utils/response');
const { ROLES } = require('../config/constants');

// role hierarchy order (higher index => more privileged)
const ROLE_ORDER = [ROLES.WORKSHOP_USER, ROLES.ZONE_OFFICER, ROLES.RB_ADMIN];

const getRoleIndex = (role) => {
  if (!role) return -1;
  const idx = ROLE_ORDER.findIndex((r) => r.toLowerCase() === role.toLowerCase());
  return idx;
};

// requireRole accepts a string or array of allowed role names
const requireRole = (allowed = []) => {
  const allowedArr = Array.isArray(allowed) ? allowed : [allowed];

  return (req, res, next) => {
    try {
      const role = req.user && req.user.roleName;
      if (!role) return sendError(res, 'NO_ROLE', 'User role not found', 403);

      // allow RB_ADMIN globally
      if (role.toLowerCase() === ROLES.RB_ADMIN.toLowerCase()) return next();

      // simple match (case-insensitive)
      if (allowedArr.some((a) => a.toLowerCase() === role.toLowerCase())) return next();

      // hierarchy: allow if user's role index >= min index of allowed roles
      const userIdx = getRoleIndex(role);
      const allowedIdxs = allowedArr.map(getRoleIndex).filter((i) => i >= 0);
      if (allowedIdxs.length > 0) {
        const minAllowed = Math.min(...allowedIdxs);
        if (userIdx >= minAllowed) return next();
      }

      return sendError(res, 'FORBIDDEN', 'Insufficient role', 403);
    } catch (err) {
      console.error('rbac error', err);
      return sendError(res, 'SERVER_ERROR', 'Server error', 500);
    }
  };
};

module.exports = requireRole;
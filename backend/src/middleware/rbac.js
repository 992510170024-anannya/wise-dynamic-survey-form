const { sendError } = require('../utils/response');

const requireRole = (allowed = []) => {
  const allowedArr = Array.isArray(allowed) ? allowed : [allowed];
  const normalizedAllowed = allowedArr.map((role) => String(role).toUpperCase());

  return (req, res, next) => {
    try {
      const role = req.user && req.user.roleName;
      if (!role) return sendError(res, 'NO_ROLE', 'User role not found', 403);

      if (normalizedAllowed.includes(String(role).toUpperCase())) return next();

      return sendError(res, 'FORBIDDEN', 'Insufficient role', 403);
    } catch (err) {
      console.error('rbac error', err);
      return sendError(res, 'SERVER_ERROR', 'Server error', 500);
    }
  };
};

module.exports = requireRole;

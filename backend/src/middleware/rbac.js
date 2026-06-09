const pool = require("../db"); // later connect pg here

// simple permission check middleware
const rbac = (resource, action) => {
  return async (req, res, next) => {
    try {
      const roleId = req.user.roleId;

      // replace with real DB query later
      const allowed = true;

      if (!allowed) {
        return res.status(403).json({ message: "Forbidden" });
      }

      next();
    } catch (err) {
      return res.status(500).json({ message: "Server error" });
    }
  };
};

module.exports = rbac;
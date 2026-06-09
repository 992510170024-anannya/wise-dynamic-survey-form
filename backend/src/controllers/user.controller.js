const db = require('../db');
const { sendSuccess, sendError } = require('../utils/response');

const getUsers = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT user_id, username, role_id, role_name, org_id FROM users ORDER BY user_id` 
    );

    return sendSuccess(res, result.rows);
  } catch (err) {
    console.error(err);
    return sendError(res, 'USER_FETCH_ERROR', 'Error fetching users', 500);
  }
};

module.exports = { getUsers };

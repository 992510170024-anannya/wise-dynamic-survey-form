//const db = require('../db');
const { sendSuccess, sendError } = require('../utils/response');

const getUsers = async (req, res) => {
  try {
    const result = await db.query(
      `
      SELECT
        ua.user_id,
        ua.username,
        ua.full_name,
        ua.email,
        ua.is_active,
        ua.created_at,
        r.role_id,
        r.role_name,
        r.role_level,
        o.org_id,
        o.org_code,
        o.org_desc,
        o.org_type
      FROM user_account ua
      JOIN role r ON r.role_id = ua.role_id
      JOIN organization o ON o.org_id = ua.org_id
      ORDER BY ua.user_id
      `
    );

    const users = result.rows.map((user) => ({
      userId: user.user_id,
      username: user.username,
      fullName: user.full_name,
      email: user.email,
      isActive: user.is_active,
      createdAt: user.created_at,
      roleId: user.role_id,
      roleName: user.role_name,
      roleLevel: user.role_level,
      orgId: user.org_id,
      orgCode: user.org_code,
      orgDesc: user.org_desc,
      orgType: user.org_type,
    }));

    return sendSuccess(res, users);
  } catch (err) {
    console.error(err);
    return sendError(res, 'USER_FETCH_ERROR', 'Error fetching users', 500);
  }
};

const changePassword = async (req, res) => {
  try {
    const { username, newPassword } = req.body;

    const hash = await bcrypt.hash(newPassword, 10);

    await db.query(
      `UPDATE user_account
       SET password_hash = $1,
           must_change_password = false
       WHERE username = $2`,
      [hash, username]
    );

    return sendSuccess(res, { message: "Password changed successfully" });
  } catch (err) {
    console.error(err);
    return sendError(res, "PASSWORD_CHANGE_ERROR", "Unable to change password", 500);
  }
};
//module.exports = {
  //getUsers,
  //changePassword
  export const changePassword = async (req,res)=>{
};
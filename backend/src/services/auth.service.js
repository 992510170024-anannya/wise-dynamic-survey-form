import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { AUTH_CONFIG, AUDIT_ACTIONS, ROLE_LEVELS } from '../config/constants.js';
import { createError } from '../utils/errors.js';

const accessSecret = process.env.JWT_SECRET || process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me';
const refreshSecret = process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET || process.env.JWT_ACCESS_SECRET || accessSecret;

function normalizeRoleLevel(roleLevel) {
  const value = String(roleLevel || '').toUpperCase();

  if (value === 'RB') return ROLE_LEVELS.RB;
  if (value === 'ZONAL') return ROLE_LEVELS.NR;
  if (value === 'WORKSHOP') return ROLE_LEVELS.WS;
  return value;
}

export async function findActiveUserByUsername(username) {
  const result = await pool.query(
    `SELECT ua.*, r.role_level, r.role_name, o.org_code, o.org_type, o.org_desc
     FROM user_account ua
     JOIN role r ON r.role_id = ua.role_id
     JOIN organization o ON o.org_id = ua.org_id
     WHERE ua.username = $1 AND ua.is_active = TRUE`,
    [username]
  );

  return result.rows[0] || null;
}

export async function findActiveUserById(userId) {
  const result = await pool.query(
    `SELECT ua.*, r.role_level, r.role_name, o.org_code, o.org_type, o.org_desc
     FROM user_account ua
     JOIN role r ON r.role_id = ua.role_id
     JOIN organization o ON o.org_id = ua.org_id
     WHERE ua.user_id = $1 AND ua.is_active = TRUE`,
    [userId]
  );

  return result.rows[0] || null;
}

export function buildAuthPayload(user) {
  return {
    userId: user.user_id,
    orgId: user.org_id,
    roleId: user.role_id,
    roleName: user.role_name,
    roleLevel: normalizeRoleLevel(user.role_level),
    orgType: user.org_type,
    orgCode: user.org_code,
    orgDesc: user.org_desc,
    username: user.username,
    fullName: user.full_name,
    email: user.email,
  };
}

export function buildUserResponse(payload) {
  return {
    userId: payload.userId,
    username: payload.username,
    fullName: payload.fullName,
    email: payload.email,
    orgId: payload.orgId,
    orgCode: payload.orgCode,
    orgDesc: payload.orgDesc,
    roleId: payload.roleId,
    roleName: payload.roleName,
    roleLevel: payload.roleLevel,
    orgType: payload.orgType,
  };
}

export async function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export function signAccessToken(payload) {
  return jwt.sign(payload, accessSecret, { expiresIn: AUTH_CONFIG.ACCESS_TOKEN_EXPIRES_IN });
}

export async function issueRefreshToken(payload) {
  return jwt.sign({ userId: payload.userId }, refreshSecret, { expiresIn: AUTH_CONFIG.REFRESH_TOKEN_EXPIRES_IN });
}

export async function resolveRefreshToken(refreshToken) {
  let decoded;

  try {
    decoded = jwt.verify(refreshToken, refreshSecret);
  } catch (error) {
    throw createError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
  }

  const user = await findActiveUserById(decoded.userId);

  if (!user) {
    throw createError(401, 'INVALID_REFRESH_TOKEN', 'Refresh token is invalid or expired.');
  }

  return user;
}

export async function clearRefreshToken() {
  return Promise.resolve();
}

export async function authenticateUser(username, password) {
  const user = await findActiveUserByUsername(username);

  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw createError(401, 'INVALID_CREDENTIALS', 'Invalid username or password.');
  }

  const payload = buildAuthPayload(user);
  const accessToken = signAccessToken(payload);
  const refreshToken = await issueRefreshToken(payload);

  return {
    accessToken,
    refreshToken,
    user: buildUserResponse(payload),
    audit: {
      userId: payload.userId,
      actionType: AUDIT_ACTIONS.LOGIN,
      entityType: 'user_account',
      entityId: payload.userId,
      newValue: { username: payload.username, loginAt: new Date().toISOString() },
    },
  };
}

export async function changeUserPassword(userId, currentPassword, newPassword) {
  if (!currentPassword || !newPassword) {
    throw createError(400, 'VALIDATION_ERROR', 'Current password and new password are required.');
  }

  if (String(newPassword).length < 8) {
    throw createError(400, 'VALIDATION_ERROR', 'New password must be at least 8 characters.');
  }

  const user = await findActiveUserById(userId);

  if (!user) {
    throw createError(401, 'UNAUTHENTICATED', 'User session is no longer active.');
  }

  const currentPasswordMatches = await verifyPassword(currentPassword, user.password_hash);

  if (!currentPasswordMatches) {
    throw createError(400, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.');
  }

  const reusesCurrentPassword = await verifyPassword(newPassword, user.password_hash);

  if (reusesCurrentPassword) {
    throw createError(400, 'VALIDATION_ERROR', 'New password must be different from current password.');
  }

  const passwordHash = await hashPassword(newPassword);

  await pool.query(
    `UPDATE user_account
     SET password_hash = $1, updated_at = NOW()
     WHERE user_id = $2`,
    [passwordHash, userId]
  );

  return buildAuthPayload(user);
}

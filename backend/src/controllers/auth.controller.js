import { AUTH_CONFIG, AUDIT_ACTIONS } from '../config/constants.js';
import {
  authenticateUser,
  buildAuthPayload,
  buildUserResponse,
  changeUserPassword,
  clearRefreshToken,
  findActiveUserById,
  issueRefreshToken,
  resolveRefreshToken,
  signAccessToken,
} from '../services/auth.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createError } from '../utils/errors.js';

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const result = await authenticateUser(username, password);

  req.audit = result.audit;
  res.cookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());
  res.json({ accessToken: result.accessToken, user: result.user });
});

export const refresh = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies[AUTH_CONFIG.REFRESH_COOKIE_NAME];

  if (!refreshToken) {
    return res.status(401).json({ error: { code: 'INVALID_REFRESH_TOKEN', message: 'Missing refresh token.' } });
  }

  const user = await resolveRefreshToken(refreshToken);
  const payload = buildAuthPayload(user);
  const accessToken = signAccessToken(payload);
  const nextRefreshToken = await issueRefreshToken(payload);

  res.cookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, nextRefreshToken, getRefreshCookieOptions());
  res.json({ accessToken, user: buildUserResponse(payload) });
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user?.userId) {
    await clearRefreshToken(req.user.userId);
    req.audit = {
      actionType: AUDIT_ACTIONS.UPDATE,
      entityType: 'user_account',
      entityId: req.user.userId,
      newValue: { loggedOutAt: new Date().toISOString() },
    };
  }

  res.clearCookie(AUTH_CONFIG.REFRESH_COOKIE_NAME, getRefreshCookieOptions());
  res.json({ success: true });
});

export const me = asyncHandler(async (req, res) => {
  const user = await findActiveUserById(req.user.userId);

  if (!user) {
    throw createError(401, 'UNAUTHENTICATED', 'User session is no longer active.');
  }

  res.json({ user: buildUserResponse(buildAuthPayload(user)) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const payload = await changeUserPassword(req.user.userId, currentPassword, newPassword);

  req.audit = {
    userId: payload.userId,
    actionType: AUDIT_ACTIONS.UPDATE,
    entityType: 'user_account',
    entityId: payload.userId,
    newValue: { passwordChangedAt: new Date().toISOString() },
  };

  res.json({ success: true, message: 'Password changed successfully.' });
});

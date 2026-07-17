import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { ROLE_ORDER } from '../config/constants.js';
import { createError } from '../utils/errors.js';

dotenv.config();

const accessSecret = process.env.JWT_SECRET || process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_me';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return next(createError(401, 'UNAUTHENTICATED', 'Missing access token.'));
  }

  try {
    req.user = jwt.verify(token, accessSecret);
    return next();
  } catch (error) {
    return next(createError(401, 'UNAUTHENTICATED', 'Invalid or expired access token.'));
  }
}

export function requireRole(requiredRole) {
  return function roleGuard(req, res, next) {
    if (!req.user || req.user.roleLevel !== requiredRole) {
      return next(createError(403, 'FORBIDDEN', 'You do not have access to this resource.'));
    }

    return next();
  };
}

export function requireRoleMin(requiredRole) {
  return function roleMinGuard(req, res, next) {
    const userRank = ROLE_ORDER[req.user?.roleLevel];
    const requiredRank = ROLE_ORDER[requiredRole];

    if (!userRank || userRank > requiredRank) {
      return next(createError(403, 'FORBIDDEN', 'You do not have access to this resource.'));
    }

    return next();
  };
}

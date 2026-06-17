import pool from '../config/db.js';

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const SENSITIVE_KEYS = ['password', 'password_hash', 'refreshToken', 'accessToken'];
const SKIPPED_PATHS = new Set([
  '/auth/refresh',
  '/api/auth/refresh',
]);

const SKIPPED_PREFIXES = [
  '/audit',
  '/api/audit',
  '/api/audit-log',
];

function shouldSkipAudit(req) {
  const path = (req.originalUrl || req.path || '').split('?')[0];

  return SKIPPED_PATHS.has(path) || SKIPPED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (!value || typeof value !== 'object') return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => {
      if (SENSITIVE_KEYS.some((sensitive) => sensitive.toLowerCase() === key.toLowerCase())) {
        return [key, '[REDACTED]'];
      }

      return [key, redact(entry)];
    })
  );
}

function defaultAuditPayload(req, res) {
  const path = (req.originalUrl || req.path || '').split('?')[0];
  const entityType = path.split('/').filter(Boolean).pop() || 'unknown';

  return {
    userId: req.user?.userId || null,
    actionType: req.method.toUpperCase(),
    entityType,
    entityId: Number(req.params?.id || req.params?.templateId || req.params?.submissionId || req.body?.id || 0) || null,
    newValue: {
      body: redact(req.body || {}),
      query: redact(req.query || {}),
      statusCode: res.statusCode,
    },
  };
}

export function auditLogger(req, res, next) {
  if (!WRITE_METHODS.has(req.method.toUpperCase()) || shouldSkipAudit(req)) {
    return next();
  }

  res.on('finish', () => {
    setImmediate(async () => {
      if (req.skipAudit || res.statusCode >= 400) {
        return;
      }

      const audit = req.audit || defaultAuditPayload(req, res);

      try {
        await pool.query(
          `INSERT INTO audit_log (user_id, action_type, entity_type, entity_id, old_value, new_value, ip_address)
           VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7)`,
          [
            audit.userId || null,
            audit.actionType,
            audit.entityType,
            audit.entityId || null,
            audit.oldValue ? JSON.stringify(redact(audit.oldValue)) : null,
            audit.newValue ? JSON.stringify(redact(audit.newValue)) : null,
            req.ip,
          ]
        );
      } catch (error) {
        console.error('auditLogger error', error);
      }
    });
  });

  next();
}

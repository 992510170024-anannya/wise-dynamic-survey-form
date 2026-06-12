const db = require('../db');

const WRITE_METHODS = ['POST', 'PUT', 'PATCH', 'DELETE'];
const SENSITIVE_KEYS = ['password', 'password_hash', 'refreshToken', 'accessToken'];

const redact = (value) => {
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
};

const getEntityType = (req) => {
  const path = req.originalUrl || req.path || '';
  return path.split('?')[0].split('/').filter(Boolean)[0] || 'unknown';
};

const getEntityId = (req) => {
  return (
    (req.params && (req.params.id || req.params.templateId || req.params.submissionId)) ||
    (req.body && (req.body.id || req.body.template_id || req.body.submission_id)) ||
    null
  );
};

const auditLogger = (req, res, next) => {
  const method = req.method.toUpperCase();
  if (!WRITE_METHODS.includes(method)) return next();

  res.on('finish', () => {
    setImmediate(async () => {
      try {
        if (!req.user || res.statusCode >= 400) return;

        await db.query(
          `
          INSERT INTO audit_log (
            user_id,
            action_type,
            entity_type,
            entity_id,
            new_value,
            ip_address
          )
          VALUES ($1, $2, $3, $4, $5::jsonb, $6)
          `,
          [
            req.user.userId,
            method,
            getEntityType(req),
            getEntityId(req),
            JSON.stringify({
              body: redact(req.body || {}),
              query: redact(req.query || {}),
              statusCode: res.statusCode,
            }),
            req.ip,
          ]
        );
      } catch (err) {
        console.error('auditLogger error', err && err.message ? err.message : err);
      }
    });
  });

  next();
};

module.exports = auditLogger;

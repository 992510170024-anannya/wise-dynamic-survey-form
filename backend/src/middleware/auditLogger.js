const db = require('../db');

// Logs write actions to audit_log table. Non-blocking: logs after response finishes.
const auditLogger = (req, res, next) => {
  const method = req.method.toUpperCase();
  if (!['POST', 'PUT', 'DELETE'].includes(method)) return next();

  // capture needed info
  const userId = req.user ? req.user.userId : null;
  const action = method;
  const entity = req.path.split('/')[1] || null;
  const entityId = req.body && req.body.id ? req.body.id : null;
  const meta = JSON.stringify({ body: req.body, query: req.query });

  // After response finished, insert audit record without blocking
  res.on('finish', () => {
    // run asynchronously
    setImmediate(async () => {
      try {
        if (!db || !db.query) return;
        await db.query(
          `INSERT INTO audit_log (user_id, action, entity, entity_id, meta, created_at) VALUES ($1,$2,$3,$4,$5,now())`,
          [userId, action, entity, entityId, meta]
        );
      } catch (err) {
        // log and continue; auditing must not break main flow
        console.error('auditLogger error', err && err.message ? err.message : err);
      }
    });
  });

  next();
};

module.exports = auditLogger;

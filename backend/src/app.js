const express = require("express");
const cookieParser = require("cookie-parser");

const cors = require('cors');
const auditLogger = require('./middleware/auditLogger');
const authRoutes = require('./routes/auth.routes');
const templateRoutes = require('./routes/templates.routes');
const submissionRoutes = require('./routes/submissions.routes');
const orgRoutes = require('./routes/orgs.routes');
const userRoutes = require('./routes/users.routes');

// controllers are exposed via their routers in ./routes/*

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || true,
    credentials: true,
  })
);
app.use(auditLogger);

app.use("/auth", authRoutes);
app.use("/templates", templateRoutes);
app.use("/submissions", submissionRoutes);
app.use('/orgs', orgRoutes);
app.use('/users', userRoutes);

// No direct controller mounts here — use route files in ./routes/

// test route
app.get("/", (req, res) => {
  res.json({ data: { message: "WISE Backend Running" } });
});

app.use((req, res) => {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Server error' } });
});

module.exports = app;

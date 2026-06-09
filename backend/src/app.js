const express = require("express");
const cookieParser = require("cookie-parser");

const cors = require('cors');
const authRoutes = require('./routes/auth.routes');
const templateRoutes = require('./routes/templates.routes');
const submissionRoutes = require('./routes/submissions.routes');
const orgRoutes = require('./routes/orgs.routes');
const userRoutes = require('./routes/users.routes');

// controllers are exposed via their routers in ./routes/*

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(cors());



app.use("/auth", authRoutes);
app.use("/templates", templateRoutes);
app.use("/submissions", submissionRoutes);
app.use('/orgs', orgRoutes);
app.use('/users', userRoutes);

// No direct controller mounts here — use route files in ./routes/

// test route
app.get("/", (req, res) => {
  res.send("WISE Backend Running");
});

module.exports = app;
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL || process.env.PG_CONNECTION_STRING;

const pool = new Pool({ connectionString, max: 10, idleTimeoutMillis: 30000 });

const query = (text, params) => pool.query(text, params);

module.exports = { query, pool };

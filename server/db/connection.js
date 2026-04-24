const { Pool } = require('pg');

// Prefer DATABASE_URL (Neon / Vercel Postgres / Heroku style) when set.
// Fall back to the discrete DB_* vars for local Postgres.
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      database: process.env.DB_NAME || 'stabilitas',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || '',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected PG pool error', err);
});

async function query(text, params) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    if (process.env.DB_LOG === 'true') {
      console.log('db', { ms: Date.now() - start, rows: result.rowCount, sql: text.slice(0, 80) });
    }
    return result;
  } catch (err) {
    const wrapped = new Error(`Database query failed: ${err.message}`);
    wrapped.status = 500;
    wrapped.cause = err;
    wrapped.code = err.code;
    throw wrapped;
  }
}

module.exports = {
  pool,
  query,
  getClient: () => pool.connect(),
};

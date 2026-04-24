require('dotenv').config({ path: require('path').resolve(__dirname, '..', '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const compatibilityRoutes = require('./routes/compatibility');
const drugSearchRoutes = require('./routes/drugSearch');
const queriesRoutes = require('./routes/queries');

const app = express();
const PORT = process.env.PORT || 3001;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

app.set('trust proxy', 1);

app.use(helmet());

// In production the client and API are same-origin on Vercel, so CORS is effectively
// a no-op there. Still allow an explicit CLIENT_URL override, or '*' for a public API.
const corsOrigin =
  CLIENT_URL === '*' ? true : CLIENT_URL;
app.use(cors({ origin: corsOrigin, credentials: CLIENT_URL !== '*' }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'stabilitas', timestamp: new Date().toISOString() });
});

app.use('/api/compatibility', compatibilityRoutes);
app.use('/api/drugs', drugSearchRoutes);
app.use('/api/queries', queriesRoutes);

app.use((req, res, _next) => {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  console.error(`[error ${status}]`, err.message, err.cause ? err.cause.message : '');
  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && err.code ? { code: err.code } : {}),
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`STABILITAS API listening on :${PORT}`);
  });
}

module.exports = app;

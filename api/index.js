// Vercel serverless entry point.
// Re-exports the Express app from /server/index.js so one function handles all /api/* routes.
// Vercel injects env vars natively; local dev picks them up via server/index.js's dotenv call.

const app = require('../server/index.js');

module.exports = app;
module.exports.default = app;

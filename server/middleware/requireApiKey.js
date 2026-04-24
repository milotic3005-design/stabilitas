module.exports = function requireApiKey(req, res, next) {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected) {
    return res.status(503).json({ error: 'Admin API disabled (ADMIN_API_KEY not configured)' });
  }
  const provided = req.header('x-api-key');
  if (!provided || provided !== expected) {
    return res.status(401).json({ error: 'Invalid or missing API key' });
  }
  next();
};

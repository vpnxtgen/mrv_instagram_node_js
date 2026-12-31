const { apiKey } = require('../config');

module.exports = (req, res, next) => {
  if (!apiKey || req.get('x-api-key') !== apiKey) {
    return res.status(401).json({ error: 'Invalid API key' });
  }
  next();
};

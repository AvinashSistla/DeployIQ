const { isDatabaseConnected } = require('../config/db');

const requireDB = (req, res, next) => {
  if (!isDatabaseConnected()) {
    return res.status(503).json({
      success: false,
      error: 'Database is unavailable. Please start MongoDB and try again.'
    });
  }
  next();
};

module.exports = requireDB;

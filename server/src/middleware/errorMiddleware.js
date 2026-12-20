const mongoose = require('mongoose');
const env = require('../config/env');

const errorMiddleware = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  if (res.headersSent) return next(err);

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `A record with that ${field} already exists.`;
  }

  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join(', ');
  }

  // Raised by Mongoose when bufferCommands is disabled and there is no connection.
  if (
    err.name === 'MongooseError' ||
    /before initial connection|buffering timed out|Client must be connected/i.test(message)
  ) {
    statusCode = 503;
    message = 'Database is unavailable. Please start MongoDB and try again.';
  }

  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON body.';
  }

  if (statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(env.NODE_ENV === 'development' && statusCode >= 500 ? { stack: err.stack } : {})
  });
};

module.exports = errorMiddleware;

const logger = require('../utils/logger');
const env = require('../config/env');

/**
 * Application-level operational error. Controllers/services throw this
 * (or subclasses/instances of it) for expected failure cases, so the
 * centralized handler below can turn them into consistent JSON responses.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, errorCode = 'INTERNAL_ERROR') {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errorCode = err.errorCode || 'INTERNAL_ERROR';

  // Translate common Mongoose errors into clean, consistent responses.
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errorCode = 'VALIDATION_ERROR';
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.code === 11000) {
    statusCode = 409;
    errorCode = 'DUPLICATE_KEY';
    message = 'A resource with these unique fields already exists';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    errorCode = 'INVALID_ID';
    message = 'Invalid identifier format';
  }

  // Log full detail server-side; never log secrets (headers/body are
  // intentionally excluded here).
  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${statusCode}`, {
      message: err.message,
    });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${statusCode} (${errorCode})`);
  }

  const body = {
    success: false,
    message,
    error: errorCode,
  };

  // Stack traces are only ever exposed in non-production environments.
  if (env.nodeEnv !== 'production' && statusCode >= 500) {
    body.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { AppError, notFoundHandler, errorHandler };

// src/middleware/error.middleware.js — Global error-handling (Stage 2)
//
// Catches any error that propagates through Express and returns a
// consistent JSON envelope. Includes the request ID for correlation
// with logs. In development, the stack trace is included.

import logger, { getRequestLogger } from '../config/logger.js';
import config from '../config/index.js';

// ---------------------------------------------------------------------------
// Custom error class
// ---------------------------------------------------------------------------

/**
 * Application error with an HTTP status code.
 * Throw this from services/controllers to control the HTTP response.
 */
export class AppError extends Error {
  /**
   * @param {string} message - Human-readable error message
   * @param {number} statusCode - HTTP status code (default 500)
   */
  constructor(message, statusCode = 500) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    Error.captureStackTrace(this, this.constructor);
  }
}

// ---------------------------------------------------------------------------
// Global error handler (4-argument Express signature)
// ---------------------------------------------------------------------------

export function globalErrorHandler(err, req, res, _next) {
  const log = getRequestLogger(logger, req);

  // Log the full error with request context
  log.error('unhandled error', {
    method: req.method,
    url: req.originalUrl,
    error: err.message,
    stack: err.stack,
  });

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;
  const isDev = config.app.env === 'development';

  const body = {
    success: false,
    error: statusCode === 500 && !isDev ? 'Internal Server Error' : err.message,
    requestId: req.requestId || null,
  };

  // Include stack trace in development
  if (isDev && err.stack) {
    body.stack = err.stack.split('\n').map((s) => s.trim());
  }

  res.status(statusCode).json(body);
}

// ---------------------------------------------------------------------------
// 404 handler — catches all unmatched routes
// ---------------------------------------------------------------------------

export function notFoundHandler(req, res) {
  const log = getRequestLogger(logger, req);

  log.warn('route not found', {
    method: req.method,
    url: req.originalUrl,
  });

  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    requestId: req.requestId || null,
  });
}

// ---------------------------------------------------------------------------
// Validation error handler — formats Joi validation errors
// ---------------------------------------------------------------------------

export function validationErrorHandler(err, req, res, next) {
  // Only handle Joi validation errors
  if (err && err.isJoi) {
    const log = getRequestLogger(logger, req);
    log.warn('validation error', {
      method: req.method,
      url: req.originalUrl,
      details: err.details,
    });

    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: err.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      })),
      requestId: req.requestId || null,
    });
  }

  next(err);
}

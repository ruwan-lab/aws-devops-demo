// src/middleware/error.middleware.js — Global error-handling middleware
//
// Catches any error that propagates through the Express middleware chain and
// returns a consistent JSON error response. Also handles 404s for routes that
// don't match any registered handler.

import logger from '../config/logger.js';

/**
 * Global error handler (4-argument signature).
 * Must be registered AFTER all routes.
 */
export function globalErrorHandler(err, req, res, _next) {
  // Log the full error for the ops team
  logger.error('Unhandled error', {
    method: req.method,
    url: req.originalUrl,
    error: err.message,
    stack: err.stack,
  });

  // Determine status code
  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500 ? 'Internal Server Error' : err.message;

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
}

/**
 * 404 middleware — catches all unmatched routes.
 * Must be registered AFTER all valid routes but BEFORE the error handler.
 */
export function notFoundHandler(req, res, _next) {
  logger.warn('Route not found', {
    method: req.method,
    url: req.originalUrl,
  });

  res.status(404).json({
    success: false,
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

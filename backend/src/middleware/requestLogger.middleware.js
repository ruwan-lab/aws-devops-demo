// src/middleware/requestLogger.middleware.js — Request/response logging
//
// Logs every incoming HTTP request and its outcome using the application logger.
// Complements Morgan (which handles console output during development).

import logger from '../config/logger.js';

/**
 * Log the start and finish of every request.
 */
export function requestLogger(req, res, next) {
  const start = Date.now();

  // Log when the response finishes
  res.on('finish', () => {
    const duration = Date.now() - start;
    const level = res.statusCode >= 400 ? 'warn' : 'info';

    logger.log(level, 'Request completed', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      duration: `${duration}ms`,
    });
  });

  next();
}

export default requestLogger;

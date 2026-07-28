// src/middleware/requestLogger.middleware.js — Structured request logging
//
// Logs every HTTP request/response cycle as a single structured JSON line
// containing request ID, client IP, method, URL, status code, and response
// time. In development mode also prints a colourised summary.

import logger, { getRequestLogger } from '../config/logger.js';

/**
 * Log the start and finish of every request in structured format.
 */
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();

  res.on('finish', () => {
    const durationNs = Number(process.hrtime.bigint() - start);
    const durationMs = (durationNs / 1e6).toFixed(2);
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';

    const log = getRequestLogger(logger, req);

    log.log(level, 'request completed', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      responseTimeMs: parseFloat(durationMs),
      clientIp: req.ip || req.socket.remoteAddress,
      userAgent: req.get('user-agent') || '-',
      contentLength: parseInt(res.get('content-length') || '0', 10),
    });
  });

  next();
}

export default requestLogger;

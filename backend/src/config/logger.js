// src/config/logger.js — Winston logger factory (Stage 2)
//
// Produces a named logger with:
//   - Console transport: structured JSON in production, colourised in dev
//   - File transports: combined application + error-only logs (JSON rotated)
//   - Request-ID injection: every log line includes the request ID when available
//
// The log directory is created automatically on startup by the server.

import { join } from 'node:path';
import winston from 'winston';
import config from './index.js';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

// ---------------------------------------------------------------------------
// Formatters
// ---------------------------------------------------------------------------

/** Human-readable format for local development */
const devFormat = printf(({ level, message, timestamp, stack, requestId, ...meta }) => {
  const id = requestId ? ` [${requestId}]` : '';
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  if (stack) {
    return `${timestamp} [${level}]${id}: ${message}\n${stack}${metaStr}`;
  }
  return `${timestamp} [${level}]${id}: ${message}${metaStr}`;
});

/**
 * Create a new Winston logger instance.
 * @param {string} label - Human-readable label (e.g. "app", "task-service")
 * @returns {winston.Logger}
 */
export function createLogger(label) {
  const logDir = join(config.paths.root, config.logging.dir);

  const transports = [];

  // --- Console transport ----------------------------------------------------
  transports.push(
    new winston.transports.Console({
      level: config.logging.level,
      format: combine(
        errors({ stack: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        config.logging.json ? json() : combine(colorize(), devFormat)
      ),
    })
  );

  // --- File transports (disabled in test env) -------------------------------
  if (config.app.env !== 'test') {
    const fileBaseFormat = combine(
      errors({ stack: true }),
      timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      json()
    );

    // Combined application log
    transports.push(
      new winston.transports.File({
        filename: join(logDir, 'app.log'),
        level: 'debug',
        maxsize: 5 * 1024 * 1024, // 5 MB
        maxFiles: 10,
        format: fileBaseFormat,
      })
    );

    // Error-only log
    transports.push(
      new winston.transports.File({
        filename: join(logDir, 'error.log'),
        level: 'error',
        maxsize: 5 * 1024 * 1024,
        maxFiles: 10,
        format: fileBaseFormat,
      })
    );
  }

  return winston.createLogger({
    level: config.logging.level,
    defaultMeta: { service: label },
    transports,
  });
}

// ---------------------------------------------------------------------------
// Child logger: creates a logger that auto-injects the request ID
// ---------------------------------------------------------------------------

/**
 * Wrap a Winston logger so that every call reads `requestId` from the active
 * async context. Use this for per-request logging.
 *
 * Usage in a middleware or handler:
 *   const log = getRequestLogger(logger, req);
 *   log.info('Processing task', { taskId: id });
 *
 * @param {winston.Logger} parentLogger
 * @param {import('express').Request} req
 * @returns {winston.Logger}
 */
export function getRequestLogger(parentLogger, req) {
  return parentLogger.child({
    requestId: req.requestId || '-',
  });
}

// Pre-built application-level logger for convenience
const logger = createLogger('app');

export default logger;

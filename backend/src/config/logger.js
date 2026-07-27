// src/config/logger.js — Winston logger factory
// Produces a named logger with three transports:
//   1. Console  – colourful, human-readable output
//   2. File     – combined application log (all levels)
//   3. File     – error-only log for alerting / troubleshooting
//
// The log directory is created automatically on startup by the server.

import { join } from 'node:path';
import winston from 'winston';
import config from './index.js';

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Human-readable log-line format
const devFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
  if (stack) {
    return `${timestamp} [${level}]: ${message}\n${stack}${metaStr}`;
  }
  return `${timestamp} [${level}]: ${message}${metaStr}`;
});

/**
 * Create a new Winston logger instance.
 * @param {string} label - Human-readable label for the logger (e.g. "app", "task-service")
 * @returns {winston.Logger}
 */
export function createLogger(label) {
  const logDir = join(config.paths.root, config.logging.dir);

  const transports = [];

  // Console transport (always enabled)
  transports.push(
    new winston.transports.Console({
      level: config.logging.level,
      format: combine(
        colorize(),
        errors({ stack: true }),
        timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        devFormat
      ),
    })
  );

  // File transports (only when not in test environment to avoid littering)
  if (config.app.env !== 'test') {
    transports.push(
      new winston.transports.File({
        filename: join(logDir, 'app.log'),
        level: 'debug',
        maxsize: 5 * 1024 * 1024, // 5 MB
        maxFiles: 5,
        format: combine(
          errors({ stack: true }),
          timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.json()
        ),
      })
    );

    transports.push(
      new winston.transports.File({
        filename: join(logDir, 'error.log'),
        level: 'error',
        maxsize: 5 * 1024 * 1024,
        maxFiles: 5,
        format: combine(
          errors({ stack: true }),
          timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
          winston.format.json()
        ),
      })
    );
  }

  return winston.createLogger({
    level: config.logging.level,
    defaultMeta: { service: label },
    transports,
  });
}

// Pre-built application-level logger for convenience
const logger = createLogger('app');

export default logger;

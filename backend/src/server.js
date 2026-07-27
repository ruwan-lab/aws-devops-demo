// src/server.js — Application entry point
//
// Bootstraps the Express app, ensures required directories exist, and
// starts the HTTP server. This file is NOT imported by tests — they use
// the app factory directly.

import 'dotenv/config';
import { mkdir } from 'node:fs/promises';
import { createApp } from './app.js';
import config from './config/index.js';
import logger from './config/logger.js';

// =============================================================================
// Startup
// =============================================================================

/**
 * Ensure required directories exist before the app starts accepting requests.
 */
async function ensureDirectories() {
  const dirs = [config.paths.data, config.paths.logs];
  for (const dir of dirs) {
    try {
      await mkdir(dir, { recursive: true });
      logger.debug('Directory ensured', { path: dir });
    } catch (err) {
      logger.warn('Could not create directory', { path: dir, error: err.message });
    }
  }
}

/**
 * Graceful shutdown handler.
 * Closes the HTTP server and gives in-flight requests time to complete.
 */
function setupGracefulShutdown(server) {
  const shutdown = async (signal) => {
    logger.info(`${signal} received — shutting down gracefully`);
    server.close(() => {
      logger.info('HTTP server closed');
      process.exit(0);
    });

    // Force exit after 10 seconds if the server hasn't closed
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// =============================================================================
// Unhandled error handlers — last line of defence
// =============================================================================

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise rejection', {
    error: reason?.message || reason,
    stack: reason?.stack,
  });
  // Don't exit — let the process recover if possible
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception — exiting', {
    error: err.message,
    stack: err.stack,
  });
  process.exit(1);
});

// =============================================================================
// Boot
// =============================================================================

async function main() {
  await ensureDirectories();

  const app = createApp();

  const server = app.listen(config.app.port, config.app.host, () => {
    logger.info('Application started', {
      name: config.app.name,
      version: config.app.version,
      environment: config.app.env,
      host: config.app.host,
      port: config.app.port,
    });
    logger.info('Health check available', {
      url: `http://${config.app.host}:${config.app.port}/api/health`,
    });
  });

  setupGracefulShutdown(server);
}

main().catch((err) => {
  logger.error('Failed to start application', { error: err.message });
  process.exit(1);
});

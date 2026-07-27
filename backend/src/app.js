// src/app.js — Express application factory
//
// Creates and configures the Express application with all middleware,
// security headers, compression, logging, and routes. Exported as a
// factory so tests can import a fresh app instance without side effects.

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import config from './config/index.js';
import routes from './routes/index.js';
import { requestLogger } from './middleware/requestLogger.middleware.js';
import { notFoundHandler, globalErrorHandler } from './middleware/error.middleware.js';

/**
 * Create a fully-configured Express application.
 * @returns {import('express').Application}
 */
export function createApp() {
  const app = express();

  // ---------------------------------------------------------------------------
  // Trust proxy — required when running behind a reverse proxy (Docker, Nginx, ALB)
  // ---------------------------------------------------------------------------
  app.set('trust proxy', 1);

  // ---------------------------------------------------------------------------
  // Security middleware
  // ---------------------------------------------------------------------------

  // Helmet sets various HTTP headers to protect against well-known web vulnerabilities
  app.use(helmet());

  // CORS — allows cross-origin requests; locked down in production via env var
  app.use(
    cors({
      origin: config.cors.origin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // ---------------------------------------------------------------------------
  // Performance middleware
  // ---------------------------------------------------------------------------

  // Gzip/deflate compression for response bodies
  app.use(compression());

  // ---------------------------------------------------------------------------
  // Rate limiting — protects against brute-force and DoS attacks
  // ---------------------------------------------------------------------------
  const limiter = rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests — please try again later',
    },
  });
  app.use('/api/', limiter);

  // ---------------------------------------------------------------------------
  // Body parsing
  // ---------------------------------------------------------------------------
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // ---------------------------------------------------------------------------
  // Logging
  // ---------------------------------------------------------------------------

  // Morgan — concise HTTP request logging to stdout
  app.use(morgan(config.app.env === 'production' ? 'combined' : 'dev'));

  // Custom structured request logger (Winston-backed)
  app.use(requestLogger);

  // ---------------------------------------------------------------------------
  // Routes — all /api/* endpoints are registered here
  // ---------------------------------------------------------------------------
  app.use(routes);

  // ---------------------------------------------------------------------------
  // Error handling (order matters — 404 first, then global catch-all)
  // ---------------------------------------------------------------------------
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}

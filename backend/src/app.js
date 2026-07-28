// src/app.js — Express application factory (Stage 2)
//
// Creates and configures the Express application with all middleware,
// security headers, compression, logging, request IDs, and routes.
// Exported as a factory so tests can import a fresh app instance.

import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import config from './config/index.js';
import routes from './routes/index.js';
import { requestIdMiddleware } from './middleware/requestId.middleware.js';
import { requestLogger } from './middleware/requestLogger.middleware.js';
import {
  notFoundHandler,
  globalErrorHandler,
  validationErrorHandler,
} from './middleware/error.middleware.js';

/**
 * Create a fully-configured Express application.
 * @returns {import('express').Application}
 */
export function createApp() {
  const app = express();

  // ---------------------------------------------------------------------------
  // Hide Express signature
  // ---------------------------------------------------------------------------
  app.disable('x-powered-by');

  // ---------------------------------------------------------------------------
  // Trust proxy — required when running behind Nginx / ALB
  // ---------------------------------------------------------------------------
  app.set('trust proxy', 1);

  // ---------------------------------------------------------------------------
  // Request ID — MUST be first so every downstream handler has req.requestId
  // ---------------------------------------------------------------------------
  app.use(requestIdMiddleware);

  // ---------------------------------------------------------------------------
  // Security middleware
  // ---------------------------------------------------------------------------
  app.use(
    helmet({
      // Let Nginx handle some headers; avoid duplicates
      frameguard: false,
      hidePoweredBy: true,
    })
  );

  // CORS
  app.use(
    cors({
      origin: config.cors.origin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      exposedHeaders: ['X-Request-ID'],
      maxAge: 86400,
    })
  );

  // ---------------------------------------------------------------------------
  // Performance middleware
  // ---------------------------------------------------------------------------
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
    // Use X-Forwarded-For when behind Nginx so client IPs are correct
    keyGenerator: (req) => {
      return req.ip || req.socket.remoteAddress;
    },
  });
  app.use('/api/', limiter);

  // ---------------------------------------------------------------------------
  // Body parsing — limit sizes to prevent oversized payload attacks
  // ---------------------------------------------------------------------------
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // ---------------------------------------------------------------------------
  // Logging
  // ---------------------------------------------------------------------------

  // Morgan — concise HTTP request logging to stdout
  app.use(morgan(config.app.env === 'production' ? 'combined' : 'dev'));

  // Custom structured request logger (Winston-backed with request IDs)
  app.use(requestLogger);

  // ---------------------------------------------------------------------------
  // Routes — all /api/* endpoints are registered here
  // ---------------------------------------------------------------------------
  app.use(routes);

  // ---------------------------------------------------------------------------
  // Error handling (order matters!)
  //   1. Validation error formatter
  //   2. 404 handler
  //   3. Global catch-all
  // ---------------------------------------------------------------------------
  app.use(validationErrorHandler);
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}

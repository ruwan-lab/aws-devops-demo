// src/config/index.js — Central application configuration
// All environment-dependent values are resolved here so the rest of the
// codebase stays portable. Add new keys as the project grows (AWS, DB, etc.).

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT_DIR = join(__dirname, '..', '..');

const config = {
  // --- Application -----------------------------------------------------------
  app: {
    name: process.env.APP_NAME || 'DevOps Demo Application',
    version: process.env.APP_VERSION || '1.0.0',
    env: process.env.NODE_ENV || 'development',
    port: parseInt(process.env.PORT, 10) || 3000,
    host: process.env.HOST || '0.0.0.0',
  },

  // --- Paths -----------------------------------------------------------------
  paths: {
    root: ROOT_DIR,
    data: join(ROOT_DIR, 'data'),
    logs: join(ROOT_DIR, 'logs'),
  },

  // --- Logging ---------------------------------------------------------------
  logging: {
    level: process.env.LOG_LEVEL || 'debug',
    dir: process.env.LOG_DIR || 'logs',
  },

  // --- CORS ------------------------------------------------------------------
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
  },

  // --- Rate Limiting ---------------------------------------------------------
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS, 10) || 15 * 60 * 1000,
    max: parseInt(process.env.RATE_LIMIT_MAX, 10) || 100,
  },
};

export default config;

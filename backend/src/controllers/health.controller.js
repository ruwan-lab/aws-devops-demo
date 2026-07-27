// src/controllers/health.controller.js — Health-check and version endpoints
//
// These endpoints are consumed by Docker health checks, load balancers,
// and monitoring tools. They should be fast and side-effect-free.

import os from 'node:os';
import config from '../config/index.js';
import { sendSuccess } from '../utils/response.js';

/**
 * GET /api/health — Standard health probe.
 * Returns uptime, hostname, and timestamp so monitoring dashboards can
 * verify the instance is alive.
 */
export function healthCheck(_req, res) {
  sendSuccess(res, {
    status: 'UP',
    version: config.app.version,
    hostname: os.hostname(),
    uptime: `${Math.floor(process.uptime())}s`,
    timestamp: new Date().toISOString(),
  });
}

/**
 * GET /api/version — Simple version endpoint.
 * Useful for CI/CD pipelines to confirm which build is running.
 */
export function versionInfo(_req, res) {
  sendSuccess(res, {
    name: config.app.name,
    version: config.app.version,
    environment: config.app.env,
  });
}

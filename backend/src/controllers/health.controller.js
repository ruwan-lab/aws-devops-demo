// src/controllers/health.controller.js — Health-check endpoints (Stage 2)
//
// Three endpoints consumed by Docker, Nginx, load balancers, and monitoring:
//   GET /api/health  — high-level status (load-balancer probe)
//   GET /api/live    — liveness: is the process alive? (Kubernetes / ECS)
//   GET /api/ready   — readiness: is the app ready to serve? (Kubernetes / ECS)

import os from 'node:os';
import config from '../config/index.js';
import { sendSuccess } from '../utils/response.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function memoryUsageMB() {
  const usage = process.memoryUsage();
  return {
    rss: Math.round(usage.rss / 1024 / 1024),
    heapTotal: Math.round(usage.heapTotal / 1024 / 1024),
    heapUsed: Math.round(usage.heapUsed / 1024 / 1024),
    external: Math.round(usage.external / 1024 / 1024),
  };
}

function cpuUsage() {
  const cpus = os.cpus();
  const load = os.loadavg();
  return {
    cores: cpus.length,
    model: cpus[0]?.model || 'unknown',
    loadAvg: {
      '1m': load[0],
      '5m': load[1],
      '15m': load[2],
    },
  };
}

function basePayload() {
  return {
    status: 'UP',
    version: config.app.version,
    hostname: os.hostname(),
    uptime: `${Math.floor(process.uptime())}s`,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    environment: config.app.env,
    nodeVersion: process.version,
    memory: memoryUsageMB(),
    cpu: cpuUsage(),
  };
}

// ---------------------------------------------------------------------------
// Endpoints
// ---------------------------------------------------------------------------

/**
 * GET /api/health — Full health probe.
 * Returns all available health data. Used by Docker health checks and
 * load-balancer target-group health checks.
 */
export function healthCheck(_req, res) {
  sendSuccess(res, basePayload());
}

/**
 * GET /api/live — Liveness probe.
 * Lightweight check: returns 200 if the process is alive.
 * Used by orchestrators (K8s, ECS) to decide whether to restart the container.
 */
export function liveness(_req, res) {
  res.status(200).json({
    success: true,
    data: {
      status: 'UP',
      timestamp: new Date().toISOString(),
    },
  });
}

/**
 * GET /api/ready — Readiness probe.
 * Returns 200 if the application is ready to accept traffic.
 * Used by orchestrators to decide whether to route requests to this instance.
 */
export function readiness(_req, res) {
  // Future: add dependency checks here (DB connection, Redis, etc.)
  res.status(200).json({
    success: true,
    data: {
      status: 'READY',
      timestamp: new Date().toISOString(),
    },
  });
}

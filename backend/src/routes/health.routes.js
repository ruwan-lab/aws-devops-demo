// src/routes/health.routes.js — Health, liveness, and readiness endpoints

import { Router } from 'express';
import { healthCheck, liveness, readiness } from '../controllers/health.controller.js';

const router = Router();

// GET /api/health  — full health probe (Docker, ALB)
router.get('/health', healthCheck);

// GET /api/live    — liveness probe (K8s, ECS)
router.get('/live', liveness);

// GET /api/ready   — readiness probe (K8s, ECS)
router.get('/ready', readiness);

export default router;

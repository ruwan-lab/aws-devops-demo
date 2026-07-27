// src/routes/index.js — Top-level route aggregator
//
// All API routes are mounted here. New feature modules register their
// sub-routers under their own namespace prefix.

import { Router } from 'express';
import taskRoutes from './task.routes.js';
import healthRoutes from './health.routes.js';

const router = Router();

// Health / version endpoints
router.use('/api', healthRoutes);

// Task management endpoints
router.use('/api/tasks', taskRoutes);

export default router;

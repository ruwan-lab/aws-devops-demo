// src/routes/health.routes.js — Health and version endpoints

import { Router } from 'express';
import { healthCheck, versionInfo } from '../controllers/health.controller.js';

const router = Router();

router.get('/health', healthCheck);
router.get('/version', versionInfo);

export default router;

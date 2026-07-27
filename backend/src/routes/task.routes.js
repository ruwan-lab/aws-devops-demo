// src/routes/task.routes.js — Task REST endpoints
//
// Mounted at /api/tasks in the main router.

import { Router } from 'express';
import * as taskController from '../controllers/task.controller.js';
import { validate } from '../middleware/validate.middleware.js';
import { createTaskSchema, updateTaskSchema } from '../models/task.model.js';

const router = Router();

// GET /api/tasks?search=...  — list (and optionally search) tasks
router.get('/', taskController.listTasks);

// GET /api/tasks/:id         — get a single task
router.get('/:id', taskController.getTask);

// POST /api/tasks            — create a task
router.post('/', validate(createTaskSchema), taskController.createTask);

// PUT /api/tasks/:id         — update a task
router.put('/:id', validate(updateTaskSchema), taskController.updateTask);

// DELETE /api/tasks/:id      — delete a task
router.delete('/:id', taskController.deleteTask);

// PATCH /api/tasks/:id/complete — mark a task as completed
router.patch('/:id/complete', taskController.markTaskComplete);

export default router;

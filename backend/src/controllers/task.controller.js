// src/controllers/task.controller.js — HTTP request handlers for Task endpoints
//
// Controllers are thin: they extract data from the request, delegate to
// the service layer, and format the HTTP response. They never touch the
// file system or database directly.

import * as taskService from '../services/task.service.js';
import { sendSuccess, sendCreated, sendNoContent, sendError } from '../utils/response.js';

// =============================================================================
// GET /api/tasks — List all tasks (supports ?search=... for filtering)
// =============================================================================

export async function listTasks(req, res, next) {
  try {
    const { search } = req.query;
    let result;

    if (search) {
      result = await taskService.searchTasks(search);
    } else {
      result = await taskService.getAllTasks();
    }

    if (result.success) {
      return sendSuccess(res, result.data, { count: result.data.length });
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// GET /api/tasks/:id — Get a single task
// =============================================================================

export async function getTask(req, res, next) {
  try {
    const result = await taskService.getTaskById(req.params.id);
    if (result.success) {
      return sendSuccess(res, result.data);
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// POST /api/tasks — Create a new task
// =============================================================================

export async function createTask(req, res, next) {
  try {
    const result = await taskService.createNewTask(req.body);
    if (result.success) {
      return sendCreated(res, result.data);
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// PUT /api/tasks/:id — Update a task
// =============================================================================

export async function updateTask(req, res, next) {
  try {
    const result = await taskService.updateTask(req.params.id, req.body);
    if (result.success) {
      return sendSuccess(res, result.data);
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// DELETE /api/tasks/:id — Delete a task
// =============================================================================

export async function deleteTask(req, res, next) {
  try {
    const result = await taskService.deleteTask(req.params.id);
    if (result.success) {
      return sendNoContent(res);
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

// =============================================================================
// PATCH /api/tasks/:id/complete — Mark task as completed
// =============================================================================

export async function markTaskComplete(req, res, next) {
  try {
    const result = await taskService.markTaskComplete(req.params.id);
    if (result.success) {
      return sendSuccess(res, result.data);
    }
    return sendError(res, result.statusCode, result.error);
  } catch (err) {
    next(err);
  }
}

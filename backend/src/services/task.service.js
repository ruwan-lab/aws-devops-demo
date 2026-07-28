// src/services/task.service.js — Business-logic layer for Task operations
//
// The service sits between controllers (HTTP concerns) and repositories
// (data persistence). It translates API-shaped data into repository calls,
// enforces business rules, and wraps repository tuples into meaningful
// results the controller can send back to the client.
//
// Adding a new storage backend? Replace the repository — the service stays
// exactly the same.

import { createTask, TASK_STATUS } from '../models/task.model.js';
import * as taskRepo from '../repositories/task.repository.js';
import logger from '../config/logger.js';

// =============================================================================
// Public service API
// =============================================================================

/**
 * Retrieve all tasks.
 * @returns {Promise<{success: boolean, data?: Array, error?: string, statusCode: number}>}
 */
export async function getAllTasks() {
  const [err, tasks] = await taskRepo.findAll();
  if (err) {
    const message = process.env.NODE_ENV === 'development'
      ? `Failed to retrieve tasks: ${err.message}`
      : 'Failed to retrieve tasks';
    logger.error(message, { error: err.message });
    return { success: false, error: message, statusCode: 500 };
  }
  return { success: true, data: tasks, statusCode: 200 };
}

/**
 * Retrieve a single task by id.
 * @param {string} id
 * @returns {Promise<{success: boolean, data?: object, error?: string, statusCode: number}>}
 */
export async function getTaskById(id) {
  const [err, task] = await taskRepo.findById(id);
  if (err) {
    logger.error('Failed to retrieve task', { id, error: err.message });
    return { success: false, error: 'Failed to retrieve task', statusCode: 500 };
  }
  if (!task) {
    return { success: false, error: `Task not found with id: ${id}`, statusCode: 404 };
  }
  return { success: true, data: task, statusCode: 200 };
}

/**
 * Create a new task.
 * @param {object} fields - { title, description?, status?, priority? }
 * @returns {Promise<{success: boolean, data?: object, error?: string, statusCode: number}>}
 */
export async function createNewTask(fields) {
  const task = createTask(fields);
  const [err] = await taskRepo.create(task);
  if (err) {
    logger.error('Failed to create task', { error: err.message });
    return { success: false, error: 'Failed to create task', statusCode: 500 };
  }
  logger.info('Task created', { id: task.id, title: task.title });
  return { success: true, data: task, statusCode: 201 };
}

/**
 * Update an existing task.
 * @param {string} id
 * @param {object} updates
 * @returns {Promise<{success: boolean, data?: object, error?: string, statusCode: number}>}
 */
export async function updateTask(id, updates) {
  // Prevent setting an empty body
  if (!updates || Object.keys(updates).length === 0) {
    return { success: false, error: 'No fields provided for update', statusCode: 400 };
  }

  const [err, updated] = await taskRepo.update(id, updates);
  if (err) {
    logger.error('Failed to update task', { id, error: err.message });
    return { success: false, error: 'Failed to update task', statusCode: 500 };
  }
  if (!updated) {
    return { success: false, error: `Task not found with id: ${id}`, statusCode: 404 };
  }
  logger.info('Task updated', { id });
  return { success: true, data: updated, statusCode: 200 };
}

/**
 * Delete a task by id.
 * @param {string} id
 * @returns {Promise<{success: boolean, error?: string, statusCode: number}>}
 */
export async function deleteTask(id) {
  const [err, deleted] = await taskRepo.remove(id);
  if (err) {
    logger.error('Failed to delete task', { id, error: err.message });
    return { success: false, error: 'Failed to delete task', statusCode: 500 };
  }
  if (!deleted) {
    return { success: false, error: `Task not found with id: ${id}`, statusCode: 404 };
  }
  logger.info('Task deleted', { id });
  return { success: true, statusCode: 204 };
}

/**
 * Search tasks by query string.
 * @param {string} query
 * @returns {Promise<{success: boolean, data?: Array, error?: string, statusCode: number}>}
 */
export async function searchTasks(query) {
  if (!query || query.trim().length === 0) {
    return { success: false, error: 'Search query is required', statusCode: 400 };
  }
  const [err, tasks] = await taskRepo.search(query.trim());
  if (err) {
    logger.error('Failed to search tasks', { query, error: err.message });
    return { success: false, error: 'Failed to search tasks', statusCode: 500 };
  }
  return { success: true, data: tasks, statusCode: 200 };
}

/**
 * Mark a task as completed.
 * @param {string} id
 * @returns {Promise<{success: boolean, data?: object, error?: string, statusCode: number}>}
 */
export async function markTaskComplete(id) {
  return updateTask(id, { status: TASK_STATUS.COMPLETED });
}

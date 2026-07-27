// src/models/task.model.js — Task data shape and validation schema
//
// This module defines:
//   1. The canonical Task constructor (creates a new task from raw fields).
//   2. Task validation schemas (Joi) used by the middleware layer.
//   3. Allowed status / priority enums so every layer agrees on valid values.
//
// Separating the model from persistence (Repository Pattern) means we can swap
// the storage backend (JSON → PostgreSQL / DynamoDB) without touching this file.

import { v4 as uuidv4 } from 'uuid';

// =============================================================================
// Enums
// =============================================================================

export const TASK_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const TASK_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

// =============================================================================
// Factory: create a new Task object
// =============================================================================

/**
 * Create a well-formed Task object.
 * @param {object} fields
 * @param {string} fields.title
 * @param {string} [fields.description]
 * @param {string} [fields.status]
 * @param {string} [fields.priority]
 * @returns {object}
 */
export function createTask({
  title,
  description = '',
  status = TASK_STATUS.PENDING,
  priority = TASK_PRIORITY.MEDIUM,
}) {
  const now = new Date().toISOString();
  return {
    id: uuidv4(),
    title,
    description,
    status,
    priority,
    createdAt: now,
    updatedAt: now,
  };
}

// =============================================================================
// Validation Schemas (Joi)
// =============================================================================

/**
 * Schema for creating a new task.
 * `title` is required; `description`, `status`, and `priority` are optional
 * and fall back to sensible defaults in the service layer.
 */
export const createTaskSchema = {
  title: { required: true, minLength: 1, maxLength: 200 },
  description: { required: false, maxLength: 2000 },
  status: { required: false, valid: Object.values(TASK_STATUS) },
  priority: { required: false, valid: Object.values(TASK_PRIORITY) },
};

/**
 * Schema for updating an existing task.
 * All fields are optional — consumers send only the fields they want to change.
 */
export const updateTaskSchema = {
  title: { required: false, minLength: 1, maxLength: 200 },
  description: { required: false, maxLength: 2000 },
  status: { required: false, valid: Object.values(TASK_STATUS) },
  priority: { required: false, valid: Object.values(TASK_PRIORITY) },
};

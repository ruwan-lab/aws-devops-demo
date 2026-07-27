// src/repositories/task.repository.js — JSON-file persistence layer for Tasks
//
// This is the ONLY module that knows about file I/O. It implements a simple
// key-value store backed by a single tasks.json file.
//
// If we ever migrate to PostgreSQL / DynamoDB, we replace THIS file with a new
// repository that implements the same contract — and nothing else changes.
//
// Contract (every repository method returns):
//   - On success: [null, result]
//   - On failure: [error, null]
//
// This tuple style keeps try/catch out of the service layer and makes error
// handling explicit.

import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import { constants } from 'node:fs';
import config from '../config/index.js';
import logger from '../config/logger.js';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const DATA_FILE = join(config.paths.data, 'tasks.json');

/**
 * Ensure the data directory and tasks.json file exist.
 * Idempotent — safe to call on every repository operation.
 */
async function ensureDataFile() {
  try {
    await access(config.paths.data, constants.F_OK);
  } catch {
    await mkdir(config.paths.data, { recursive: true });
    logger.info('Created data directory', { path: config.paths.data });
  }

  try {
    await access(DATA_FILE, constants.F_OK);
  } catch {
    await writeFile(DATA_FILE, '[]', 'utf-8');
    logger.info('Initialised tasks data file', { path: DATA_FILE });
  }
}

/**
 * Read all tasks from the JSON file.
 * @returns {Promise<[Error|null, Array]>}
 */
async function readAll() {
  try {
    await ensureDataFile();
    const raw = await readFile(DATA_FILE, 'utf-8');
    const tasks = JSON.parse(raw);
    // Sanity check: the file should always contain an array
    if (!Array.isArray(tasks)) {
      throw new Error('tasks.json is corrupted (not an array)');
    }
    return [null, tasks];
  } catch (err) {
    return [err, null];
  }
}

/**
 * Write the full tasks array back to disk.
 * @param {Array} tasks
 * @returns {Promise<[Error|null, boolean]>}
 */
async function writeAll(tasks) {
  try {
    await ensureDataFile();
    const json = JSON.stringify(tasks, null, 2);
    await writeFile(DATA_FILE, json, 'utf-8');
    return [null, true];
  } catch (err) {
    return [err, null];
  }
}

// ---------------------------------------------------------------------------
// Public repository API
// ---------------------------------------------------------------------------

/**
 * Find all tasks, optionally filtered by a predicate.
 * @param {Function} [predicate] - Optional filter function (task) => boolean
 * @returns {Promise<[Error|null, Array]>}
 */
export async function findAll(predicate = null) {
  const [err, tasks] = await readAll();
  if (err) return [err, null];

  if (typeof predicate === 'function') {
    return [null, tasks.filter(predicate)];
  }
  return [null, tasks];
}

/**
 * Find a single task by its id.
 * @param {string} id
 * @returns {Promise<[Error|null, object|null]>}
 */
export async function findById(id) {
  const [err, tasks] = await readAll();
  if (err) return [err, null];

  const task = tasks.find((t) => t.id === id);
  return [null, task || null];
}

/**
 * Create a new task and persist it.
 * @param {object} task - A fully-formed task object (from createTask)
 * @returns {Promise<[Error|null, object]>}
 */
export async function create(task) {
  const [err, tasks] = await readAll();
  if (err) return [err, null];

  tasks.push(task);
  const [writeErr] = await writeAll(tasks);
  if (writeErr) return [writeErr, null];

  return [null, task];
}

/**
 * Update an existing task by id.
 * @param {string} id
 * @param {object} updates - Fields to merge into the existing task
 * @returns {Promise<[Error|null, object|null]>}
 */
export async function update(id, updates) {
  const [err, tasks] = await readAll();
  if (err) return [err, null];

  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return [null, null]; // not found

  const updated = {
    ...tasks[index],
    ...updates,
    id: tasks[index].id, // id is immutable
    createdAt: tasks[index].createdAt, // createdAt is immutable
    updatedAt: new Date().toISOString(),
  };

  tasks[index] = updated;
  const [writeErr] = await writeAll(tasks);
  if (writeErr) return [writeErr, null];

  return [null, updated];
}

/**
 * Delete a task by id.
 * @param {string} id
 * @returns {Promise<[Error|null, boolean]>}
 */
export async function remove(id) {
  const [err, tasks] = await readAll();
  if (err) return [err, null];

  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) return [null, false]; // not found

  tasks.splice(index, 1);
  const [writeErr] = await writeAll(tasks);
  if (writeErr) return [writeErr, null];

  return [null, true];
}

/**
 * Search tasks by a query string (case-insensitive match against title & description).
 * @param {string} query
 * @returns {Promise<[Error|null, Array]>}
 */
export async function search(query) {
  const q = query.toLowerCase();
  return findAll(
    (task) =>
      task.title.toLowerCase().includes(q) ||
      (task.description && task.description.toLowerCase().includes(q))
  );
}

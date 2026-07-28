// tests/task.test.js — Unit tests for the Task REST API
//
// Tests exercise the Express app through supertest, hitting real HTTP
// endpoints. The app factory (createApp) gives us a clean app per test
// without starting an actual TCP server.

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { unlink, access } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

const __filename = fileURLToPath(import.meta.url);
const __dirname = new URL('.', import.meta.url).pathname;
const ROOT = join(__dirname, '..');
const DATA_FILE = join(ROOT, 'data', 'tasks.json');

let app;

beforeAll(async () => {
  // Start with a clean data file
  try {
    await access(DATA_FILE, constants.F_OK);
    await unlink(DATA_FILE);
  } catch {
    // file doesn't exist — that's fine
  }

  app = createApp();
});

afterAll(async () => {
  // Clean up test data
  try {
    await unlink(DATA_FILE);
  } catch {
    // nothing to clean up
  }
});

// ---------------------------------------------------------------------------
// Health endpoints
// ---------------------------------------------------------------------------

describe('Health Endpoints', () => {
  it('GET /api/health returns UP status with full details', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
    expect(res.body.data.version).toBeDefined();
    expect(res.body.data.hostname).toBeDefined();
    expect(res.body.data.uptime).toBeDefined();
    expect(res.body.data.timestamp).toBeDefined();
    expect(res.body.data.environment).toBe('test');
    expect(res.body.data.memory).toBeDefined();
    expect(res.body.data.cpu).toBeDefined();
    expect(res.body.data.nodeVersion).toBeDefined();
  });

  it('GET /api/live returns liveness status', async () => {
    const res = await request(app).get('/api/live');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('UP');
  });

  it('GET /api/ready returns readiness status', async () => {
    const res = await request(app).get('/api/ready');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('READY');
  });
});

// ---------------------------------------------------------------------------
// Task CRUD endpoints
// ---------------------------------------------------------------------------

describe('Task API', () => {
  let createdTaskId;

  // ---- CREATE ---------------------------------------------------------------

  it('POST /api/tasks creates a new task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({
        title: 'Write unit tests',
        description: 'Create comprehensive test coverage',
        priority: 'high',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBeDefined();
    expect(res.body.data.title).toBe('Write unit tests');
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.priority).toBe('high');
    expect(res.body.data.createdAt).toBeDefined();
    expect(res.body.data.updatedAt).toBeDefined();

    createdTaskId = res.body.data.id;
  });

  it('POST /api/tasks returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ description: 'No title here' })
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details).toBeDefined();
  });

  it('POST /api/tasks returns 400 when title is too long', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'x'.repeat(201) })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  it('POST /api/tasks returns 400 for invalid status', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Test', status: 'invalid_status' })
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  // ---- READ ALL -------------------------------------------------------------

  it('GET /api/tasks returns all tasks', async () => {
    const res = await request(app).get('/api/tasks').expect(200);

    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.meta.count).toBeGreaterThanOrEqual(1);
  });

  // ---- READ ONE -------------------------------------------------------------

  it('GET /api/tasks/:id returns the created task', async () => {
    const res = await request(app)
      .get(`/api/tasks/${createdTaskId}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.id).toBe(createdTaskId);
    expect(res.body.data.title).toBe('Write unit tests');
  });

  it('GET /api/tasks/:id returns 404 for unknown id', async () => {
    const res = await request(app)
      .get('/api/tasks/00000000-0000-0000-0000-000000000000')
      .expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('not found');
  });

  // ---- UPDATE ---------------------------------------------------------------

  it('PUT /api/tasks/:id updates the task', async () => {
    const res = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .send({ status: 'in_progress', title: 'Write unit tests (updated)' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('in_progress');
    expect(res.body.data.title).toBe('Write unit tests (updated)');
    // createdAt should NOT have changed
    expect(res.body.data.createdAt).toBeDefined();
  });

  it('PUT /api/tasks/:id returns 404 for unknown task', async () => {
    const res = await request(app)
      .put('/api/tasks/00000000-0000-0000-0000-000000000000')
      .send({ title: 'Nope' })
      .expect(404);

    expect(res.body.success).toBe(false);
  });

  it('PUT /api/tasks/:id returns 400 for empty body', async () => {
    const res = await request(app)
      .put(`/api/tasks/${createdTaskId}`)
      .send({})
      .expect(400);

    expect(res.body.success).toBe(false);
  });

  // ---- MARK COMPLETE --------------------------------------------------------

  it('PATCH /api/tasks/:id/complete marks task as completed', async () => {
    const res = await request(app)
      .patch(`/api/tasks/${createdTaskId}/complete`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe('completed');
  });

  // ---- SEARCH ---------------------------------------------------------------

  it('GET /api/tasks?search=unit searches tasks', async () => {
    const res = await request(app)
      .get('/api/tasks?search=unit')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].title).toContain('unit');
  });

  it('GET /api/tasks?search=nonexistent returns empty array', async () => {
    const res = await request(app)
      .get('/api/tasks?search=zzzzzzzznomatch')
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(0);
  });

  // ---- DELETE ---------------------------------------------------------------

  it('DELETE /api/tasks/:id deletes the task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .expect(204);

    expect(res.body).toEqual({});
  });

  it('DELETE /api/tasks/:id returns 404 for already-deleted task', async () => {
    const res = await request(app)
      .delete(`/api/tasks/${createdTaskId}`)
      .expect(404);

    expect(res.body.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// 404 middleware
// ---------------------------------------------------------------------------

describe('404 Handling', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent').expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.error).toContain('Route not found');
  });
});

// src/utils/response.js — Standardised API response helpers
//
// Every controller sends responses through these helpers. This keeps the
// JSON envelope consistent across every endpoint and makes it trivial for
// consumers (CLI, SPA, mobile app) to parse results.
//
// Envelope shape:
//   { success: boolean, data?: any, error?: string, meta?: object }

/**
 * Send a successful 200 OK response.
 * @param {import('express').Response} res
 * @param {*} data
 * @param {object} [meta]
 */
export function sendSuccess(res, data, meta = {}) {
  return res.status(200).json({
    success: true,
    data,
    ...(Object.keys(meta).length && { meta }),
  });
}

/**
 * Send a successful 201 Created response.
 * @param {import('express').Response} res
 * @param {*} data
 */
export function sendCreated(res, data) {
  return res.status(201).json({
    success: true,
    data,
  });
}

/**
 * Send a successful 204 No Content response.
 * @param {import('express').Response} res
 */
export function sendNoContent(res) {
  return res.status(204).send();
}

/**
 * Send an error response.
 * @param {import('express').Response} res
 * @param {number} statusCode
 * @param {string} message
 * @param {object} [details]
 */
export function sendError(res, statusCode, message, details = null) {
  const body = {
    success: false,
    error: message,
  };
  if (details) {
    body.details = details;
  }
  return res.status(statusCode).json(body);
}

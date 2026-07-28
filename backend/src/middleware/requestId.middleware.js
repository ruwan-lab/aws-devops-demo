// src/middleware/requestId.middleware.js — Request ID generator
//
// Attaches a unique UUID v4 to every incoming request. The ID is stored on
// `req.requestId` and echoed back to the client in the `X-Request-ID` response
// header. If the client sends an `X-Request-ID` header, it is reused (trace
// propagation) — otherwise a new one is generated.
//
// This ID appears in every log line and error response, enabling end-to-end
// request tracing across the Nginx → Node.js boundary.

import { v4 as uuidv4 } from 'uuid';

/**
 * Express middleware: generate or propagate a request ID.
 *
 * @returns {import('express').RequestHandler}
 */
export function requestIdMiddleware(req, res, next) {
  // Reuse incoming request ID for distributed tracing, or generate a new one
  const id = req.get('x-request-id') || uuidv4();

  // Store on the request object for downstream handlers and loggers
  req.requestId = id;

  // Echo back to the client so they can correlate
  res.setHeader('X-Request-ID', id);

  next();
}

export default requestIdMiddleware;

// src/middleware/validate.middleware.js — Request validation using Joi
//
// Generates an Express middleware that validates req.body, req.query, or
// req.params against a Joi schema derived from the model's schema definitions.
//
// Usage in a route:
//   router.post('/', validate(createTaskSchema), taskController.create);

import Joi from 'joi';
import { sendError } from '../utils/response.js';

/**
 * Convert a model schema definition into a Joi object schema.
 *
 * Model schemas look like:
 *   { title: { required: true, minLength: 1, maxLength: 200 }, ... }
 *
 * @param {object} schemaDef - The model schema definition
 * @returns {Joi.ObjectSchema}
 */
function buildJoiSchema(schemaDef) {
  const shape = {};
  for (const [field, rules] of Object.entries(schemaDef)) {
    let validator;

    // Determine base type — default to string for simplicity
    const type = rules.type || 'string';
    if (type === 'string') {
      validator = Joi.string();
    } else if (type === 'number') {
      validator = Joi.number();
    } else if (type === 'boolean') {
      validator = Joi.boolean();
    } else {
      validator = Joi.string();
    }

    // Apply validation rules
    if (rules.minLength !== undefined) {
      validator = validator.min(rules.minLength);
    }
    if (rules.maxLength !== undefined) {
      validator = validator.max(rules.maxLength);
    }
    if (rules.valid) {
      validator = validator.valid(...rules.valid);
    }
    if (rules.pattern) {
      validator = validator.pattern(new RegExp(rules.pattern));
    }

    // Mark as required or optional
    if (rules.required) {
      validator = validator.required();
    } else {
      validator = validator.optional().allow('', null);
    }

    shape[field] = validator;
  }

  return Joi.object(shape).unknown(false);
}

/**
 * Create an Express middleware that validates the request against a schema.
 *
 * @param {object} schemaDef - Model schema definition from the model layer
 * @param {'body'|'query'|'params'} [source='body'] - Where to find the data
 * @returns {import('express').RequestHandler}
 */
export function validate(schemaDef, source = 'body') {
  const schema = buildJoiSchema(schemaDef);

  return (req, res, next) => {
    const data = req[source];
    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((d) => ({
        field: d.path.join('.'),
        message: d.message,
      }));
      return sendError(res, 400, 'Validation failed', details);
    }

    // Replace the source with the sanitised value
    req[source] = value;
    next();
  };
}

export default validate;

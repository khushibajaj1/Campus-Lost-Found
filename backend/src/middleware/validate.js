import { ApiError } from '../utils/ApiError.js';

// validate({ body, query, params }) -> parsed values on req.valid
export const validate = (schemas) => (req, _res, next) => {
  const valid = {};
  const errors = [];
  for (const part of ['params', 'query', 'body']) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (result.success) valid[part] = result.data;
    else
      for (const issue of result.error.issues)
        errors.push({ field: [part === 'body' ? '' : part, ...issue.path].filter(Boolean).join('.'), message: issue.message });
  }
  if (errors.length) return next(ApiError.badRequest('Validation failed', errors));
  req.valid = valid;
  return next();
};

import { AppError } from './errorHandler.js';

export function validate(schema, target = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message,
      }));
      return next(
        new AppError(details[0]?.message || 'Validation failed', 400, details)
      );
    }

    if (target === 'body') {
      req.body = result.data;
    } else {
      req.validated = { ...req.validated, [target]: result.data };
    }
    return next();
  };
}

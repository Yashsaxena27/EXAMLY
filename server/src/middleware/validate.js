import mongoose from 'mongoose';
import { recordAuditEvent } from '../services/auditService.js';
import { AppError } from './errorHandler.js';

export function validate(schema, target = 'body') {
  return async (req, _res, next) => {
    const result = schema.safeParse(req[target]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || target,
        message: issue.message,
      }));
      await recordAuditEvent({
        actorId: req.user?._id || null,
        eventType: 'SECURITY_VALIDATION_FAILURE',
        action: 'request.schema_validation_failed',
        resourceType: 'route',
        resourceId: req.originalUrl?.split('?')[0] || null,
        outcome: 'failure',
        requestId: req.requestId,
        metadata: {
          method: req.method,
          target,
          fields: details.map((d) => d.field).slice(0, 10),
        },
      });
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

export function validateObjectId(paramName = 'id') {
  return async (req, _res, next) => {
    const value = req.params?.[paramName];
    if (typeof value !== 'string' || !mongoose.Types.ObjectId.isValid(value)) {
      await recordAuditEvent({
        actorId: req.user?._id || null,
        eventType: 'SECURITY_VALIDATION_FAILURE',
        action: 'request.invalid_object_id',
        resourceType: 'route',
        resourceId: req.originalUrl?.split('?')[0] || null,
        outcome: 'failure',
        requestId: req.requestId,
        metadata: {
          method: req.method,
          paramName,
        },
      });
      return next(new AppError('Invalid resource identifier', 400));
    }
    return next();
  };
}

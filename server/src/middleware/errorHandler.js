export class AppError extends Error {
  constructor(message, statusCode = 500, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
    details = undefined;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const firstError = Object.values(err.errors || {})[0];
    message = firstError?.message || 'Validation failed';
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate resource conflict';
    details = undefined;
  } else if (
    err.name === 'JsonWebTokenError' ||
    err.name === 'TokenExpiredError'
  ) {
    statusCode = 401;
    message = 'Invalid or expired session';
    details = undefined;
  }

  const isProd = process.env.NODE_ENV === 'production';

  if (statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        event: 'unhandled_api_error',
        requestId: req?.requestId || null,
        statusCode,
        name: err.name || 'Error',
        message: err.message || 'Internal server error',
        ...(isProd ? {} : { stack: err.stack }),
      })
    );
  }

  res.status(statusCode).json({
    status: 'error',
    message: isProd && statusCode >= 500 ? 'Internal server error' : message,
    ...(req?.requestId ? { requestId: req.requestId } : {}),
    ...(details ? { details } : {}),
    ...(!isProd && statusCode >= 500 && err.stack ? { stack: err.stack } : {}),
  });
}

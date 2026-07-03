import { logger } from "../utils/logger.js";
import { ApiError } from "../utils/ApiError.js";
import { isProduction } from "../config/env.js";

export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Manzil topilmadi: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  const isApiError = err instanceof ApiError;
  const statusCode = isApiError ? err.statusCode : err.statusCode || 500;
  const message = err.message || "Server xatosi";

  logger.error(message, {
    statusCode,
    path: req.originalUrl,
    method: req.method,
    userId: req.user?.sub,
    details: isApiError ? err.details : undefined,
    stack: !isProduction ? err.stack : undefined,
  });

  res.status(statusCode).json({
    ok: false,
    message,
    ...(isApiError && err.details ? { details: err.details } : {}),
    ...(!isProduction && !isApiError ? { stack: err.stack } : {}),
  });
}

/** Wraps an async route handler so rejected promises reach errorHandler. */
export function asyncHandler(fn) {
  return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

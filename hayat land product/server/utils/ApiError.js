export class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.details = details;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }
  static unauthorized(message = "Avtorizatsiya talab qilinadi") {
    return new ApiError(401, message);
  }
  static forbidden(message = "Ruxsat etilmagan") {
    return new ApiError(403, message);
  }
  static notFound(message = "Topilmadi") {
    return new ApiError(404, message);
  }
  static conflict(message) {
    return new ApiError(409, message);
  }
}

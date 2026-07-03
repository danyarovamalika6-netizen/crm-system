import { ApiError } from "../utils/ApiError.js";

/**
 * Restricts a route to one or more roles, e.g. requireRole("DIREKTOR", "ADMIN").
 * Must be used after requireAuth.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) return next(new ApiError(401, "Avtorizatsiya talab qilinadi"));
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, "Bu amal uchun ruxsatingiz yo'q"));
    }
    next();
  };
}

/** Restricts a request to records within the caller's own branch, unless DIREKTOR. */
export function scopeToBranch(req, _res, next) {
  if (req.user?.role === "DIREKTOR") return next();
  req.branchId = req.user?.branchId || null;
  next();
}

export const ROLES = Object.freeze({
  DIREKTOR: "DIREKTOR",
  ADMIN: "ADMIN",
  TEACHER: "TEACHER",
});

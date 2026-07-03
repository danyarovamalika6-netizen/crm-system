import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Verifies the Bearer JWT on the Authorization header and attaches the
 * decoded payload to req.user. Use `optionalAuth` for routes that work
 * both authenticated and anonymously.
 */
export function requireAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return next(new ApiError(401, "Avtorizatsiya talab qilinadi (token topilmadi)"));
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = payload;
    return next();
  } catch (err) {
    return next(new ApiError(401, "Token yaroqsiz yoki muddati tugagan"));
  }
}

export function optionalAuth(req, _res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (token) {
    try {
      req.user = jwt.verify(token, env.JWT_SECRET);
    } catch {
      req.user = null;
    }
  }
  next();
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      username: user.username,
      role: user.role,
      branchId: user.branchId || null,
      name: user.name,
      oqituvchiIsm: user.oqituvchiIsm || null,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export function signRefreshToken(user) {
  return jwt.sign({ sub: String(user.id), type: "refresh" }, env.JWT_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN,
  });
}

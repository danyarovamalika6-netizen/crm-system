import { Router } from "express";
import bcrypt from "bcryptjs";
import rateLimit from "express-rate-limit";
import { validate } from "../middleware/validate.js";
import { loginSchema } from "../validation/schemas.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { signAccessToken, signRefreshToken, requireAuth } from "../middleware/auth.js";
import { supabaseAdmin, isSupabaseConfigured } from "../lib/supabaseAdmin.js";
import { recordAudit } from "../utils/audit.js";
import { logger } from "../utils/logger.js";

export const authRouter = Router();

// Throttle login attempts to slow down brute-force / credential-stuffing attacks.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, message: "Juda ko'p urinish. Birozdan keyin qayta urinib ko'ring." },
});

/**
 * POST /api/auth/login
 * Authenticates against Supabase `profiles` using bcrypt-hashed credentials
 * stored in `profiles.password_hash` and issues a short-lived JWT access
 * token + longer-lived refresh token.
 */
authRouter.post(
  "/login",
  loginLimiter,
  validate({ body: loginSchema }),
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    let user = null;

    if (isSupabaseConfigured && supabaseAdmin) {
      const { data, error } = await supabaseAdmin
        .from("profiles")
        .select("*")
        .eq("username", username)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      if (data && data.password_hash && (await bcrypt.compare(password, data.password_hash))) {
        user = {
          id: data.id,
          name: data.full_name,
          username: data.username,
          role: data.role,
          branchId: data.branch_id,
          oqituvchiIsm: data.teacher_name,
        };
      }
    }

    if (!user) {
      throw ApiError.unauthorized("Login yoki parol noto'g'ri");
    }

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    await recordAudit(
      { user: { sub: user.id, branchId: user.branchId, name: user.name } },
      { action: "LOGIN", tableName: "profiles", recordId: user.id }
    );

    logger.info("Login muvaffaqiyatli", { username: user.username });

    res.json({
      ok: true,
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, username: user.username, role: user.role, branchId: user.branchId },
    });
  })
);

authRouter.post(
  "/logout",
  requireAuth,
  asyncHandler(async (req, res) => {
    await recordAudit(req, { action: "LOGOUT", tableName: "profiles", recordId: req.user?.sub });
    res.json({ ok: true });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ ok: true, user: req.user });
  })
);

import express from "express";
import { createServer } from "http";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import rateLimit from "express-rate-limit";
import { existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";

import { legacyDataRouter } from "./routes/legacyData.routes.js";
import { telegramRouter } from "./routes/telegram.routes.js";
import { authRouter } from "./routes/auth.routes.js";
import { studentsRouter } from "./routes/students.routes.js";
import { exportRouter } from "./routes/export.routes.js";
import { auditRouter } from "./routes/audit.routes.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

// ─── Security & infra middleware ───────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false })); // CSP disabled: SPA build handles its own inline styles/scripts
app.use(
  cors({
    origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: "2mb" }));
app.use(requestLogger);

// Global rate limiter (sensible default; /api/auth/login has its own stricter limiter)
app.use(
  "/api",
  rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    limit: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

// ─── Static files (React build) ────────────────────────────────────────────
const distPath = join(__dirname, "..", "dist");
app.use(express.static(distPath));

// ─── Health check ───────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, status: "healthy", time: new Date().toISOString(), env: env.NODE_ENV });
});

// ─── Legacy routes (preserved — existing frontend keeps working as-is) ────
app.use("/api", legacyDataRouter);
app.use("/api/telegram", telegramRouter);

// ─── New production-ready REST API (v1) ────────────────────────────────────
app.use("/api/auth", authRouter);
app.use("/api/v1/students", studentsRouter);
app.use("/api/v1/export", exportRouter);
app.use("/api/v1/audit-logs", auditRouter);

// ─── SPA fallback ───────────────────────────────────────────────────────────
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  const indexPath = join(distPath, "index.html");
  if (existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send("Build topilmadi. Avval `npm run build` qiling.");
  }
});

// ─── Error handling (must be last) ─────────────────────────────────────────
app.use(notFoundHandler);
app.use(errorHandler);

// ─── Start ───────────────────────────────────────────────────────────────────
createServer(app).listen(env.PORT, () => {
  logger.info(`✅ Hayat Land server ishga tushdi: http://localhost:${env.PORT}`);
  logger.info(`🤖 Telegram bot: ${env.TELEGRAM_BOT_TOKEN ? "✅ Token mavjud" : "⚠️  Token yo'q (.env ga kiriting)"}`);
  logger.info(`🗄️  Supabase: ${env.SUPABASE_URL ? "✅ Ulangan" : "⚠️  Sozlanmagan"}`);
});

export default app;

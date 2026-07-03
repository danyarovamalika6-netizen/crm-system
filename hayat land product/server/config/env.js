import "dotenv/config";

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  return value;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 3000,

  // JWT auth
  JWT_SECRET: required("JWT_SECRET", "dev-only-insecure-secret-change-me"),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "12h",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "30d",

  // Supabase (optional — falls back to local JSON db when unset)
  SUPABASE_URL: process.env.SUPABASE_URL || "",
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY || "",

  // Telegram (existing feature, preserved)
  TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || "",
  TELEGRAM_ADMIN_CHAT_ID: process.env.TELEGRAM_ADMIN_CHAT_ID || "",

  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || "*",

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 300,

  // Logging
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
};

export const isProduction = env.NODE_ENV === "production";
export const isSupabaseConfigured = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

if (isProduction && env.JWT_SECRET === "dev-only-insecure-secret-change-me") {
  // eslint-disable-next-line no-console
  console.warn(
    "⚠️  JWT_SECRET is using the insecure default value in production. Set a strong JWT_SECRET in your environment."
  );
}

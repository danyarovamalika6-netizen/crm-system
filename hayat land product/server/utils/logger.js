import winston from "winston";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { mkdirSync, existsSync } from "fs";
import { env } from "../config/env.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const logsDir = join(__dirname, "..", "..", "logs");
if (!existsSync(logsDir)) mkdirSync(logsDir, { recursive: true });

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const consoleFormat = combine(
  colorize(),
  timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  errors({ stack: true }),
  printf(({ level, message, timestamp: ts, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : "";
    return `[${ts}] ${level}: ${stack || message}${metaStr}`;
  })
);

export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  format: combine(timestamp(), errors({ stack: true }), json()),
  defaultMeta: { service: "hayatland-api" },
  transports: [
    new winston.transports.File({ filename: join(logsDir, "error.log"), level: "error" }),
    new winston.transports.File({ filename: join(logsDir, "combined.log") }),
  ],
  exceptionHandlers: [new winston.transports.File({ filename: join(logsDir, "exceptions.log") })],
  rejectionHandlers: [new winston.transports.File({ filename: join(logsDir, "rejections.log") })],
});

if (!env.NODE_ENV || env.NODE_ENV !== "production") {
  logger.add(new winston.transports.Console({ format: consoleFormat }));
}

export default logger;

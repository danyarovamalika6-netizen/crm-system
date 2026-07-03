/**
 * Backward-compatible entry point.
 * The actual server implementation now lives in ./server/index.js
 * (professional folder structure: config/middleware/routes/utils/lib).
 * This file is kept so existing deploy configs (`node server.js`,
 * `npm start`) continue to work unchanged.
 */
import "./server/index.js";

/**
 * Browser CORS for shop + admin.
 *
 * Dev: any http(s)://localhost:PORT or 127.0.0.1:PORT is allowed
 *      (covers Vite on 5173, 5174, 5175, 5276, etc.).
 * Prod: only origins listed in CORS_ORIGINS (+ optional exact local fallbacks).
 *
 * Always also allow exact entries from CORS_ORIGINS (comma-separated).
 */
const LOCAL_HOST_RE =
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export function getAllowedCorsOrigins() {
  return String(process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

function isDevMode() {
  return String(process.env.NODE_ENV || "development").toLowerCase() !== "production";
}

export function isOriginAllowed(origin) {
  if (!origin) return true;

  const allowed = getAllowedCorsOrigins();
  if (allowed.includes(origin)) return true;

  // Local Vite / tooling can bind any free port
  if (isDevMode() && LOCAL_HOST_RE.test(origin)) return true;

  return false;
}

export function corsOptions() {
  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-User-Email"],
  };
}

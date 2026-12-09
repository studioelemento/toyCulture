/**
 * Dev: leave VITE_API_BASE empty — Vite proxies /api to localhost:5000.
 * Production: set VITE_API_BASE to your live API origin (no trailing slash).
 */
export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  const base = String(import.meta.env.VITE_API_BASE || '').trim().replace(/\/$/, '');
  return base ? `${base}${normalized}` : normalized;
}
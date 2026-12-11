/**
 * Public storefront config — set in .env / .env.production (VITE_*).
 */

/** Bundled header/footer logo (not the OG social preview image). */
export const DEFAULT_LOGO_PATH = '/brand-logo.avif';

/** Fallback if bundled file missing — live site asset. */
export const DEFAULT_LOGO_REMOTE =
  'https://toyculture.in/wp-content/uploads/2025/09/TOY-CULTURE-1.avif';

function trimOrigin(value) {
  return String(value || '').trim().replace(/\/$/, '');
}

export function getSiteOrigin() {
  const configured = trimOrigin(import.meta.env.VITE_SITE_URL);
  if (configured) return configured;
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5173';
}

export function getLogoUrl() {
  const configured = String(import.meta.env.VITE_LOGO_URL || '').trim();
  if (configured) return configured;
  return `${getSiteOrigin()}${DEFAULT_LOGO_PATH}`;
}

export function getSupportEmail() {
  return String(import.meta.env.VITE_SUPPORT_EMAIL || 'support@toyculture.in').trim();
}

export function getSupportPhone() {
  return String(import.meta.env.VITE_SUPPORT_PHONE || '+91 98765 43210').trim();
}

export function getSupportWhatsApp() {
  return String(import.meta.env.VITE_SUPPORT_WHATSAPP || getSupportPhone()).trim();
}

export function getCompanyAddress() {
  return String(
    import.meta.env.VITE_COMPANY_ADDRESS ||
      'Revathy, Near Marthoma Church, Karakkamandapam, Trivandrum, Kerala 695020'
  ).trim();
}

export function getSupportContactLine() {
  return `${getSupportEmail()} | ${getSupportPhone()}`;
}

/** Digits only, for wa.me links (default 919876543210). */
export function getWhatsAppDigits() {
  const raw = String(import.meta.env.VITE_SUPPORT_WHATSAPP_DIGITS || '919876543210');
  return raw.replace(/\D/g, '');
}

export function getWhatsAppUrl() {
  return `https://wa.me/${getWhatsAppDigits()}`;
}
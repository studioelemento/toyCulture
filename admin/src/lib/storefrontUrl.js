/**
 * Customer shop origin for "Live Shop" links.
 * Dev: http://localhost:5173 (default). Prod: set VITE_STOREFRONT_URL on Hostinger.
 */
export function getStorefrontOrigin() {
  const configured = String(
    import.meta.env.VITE_STOREFRONT_URL || import.meta.env.VITE_SITE_URL || ''
  ).trim();
  if (configured) return configured.replace(/\/$/, '');
  return 'http://localhost:5173';
}

export function storefrontUrl(path = '/') {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${getStorefrontOrigin()}${normalized}`;
}
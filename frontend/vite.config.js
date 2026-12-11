import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = (env.VITE_SITE_URL || 'http://localhost:5173').replace(/\/$/, '');
  const ogImage =
    env.VITE_OG_IMAGE?.trim() || `${siteUrl}/og-share.png`;
  const logoUrl =
    env.VITE_LOGO_URL?.trim() || `${siteUrl}/brand-logo.avif`;

  return {
  plugins: [
    react(),
    {
      name: 'inject-html-seo',
      transformIndexHtml(html) {
        return html
          .replaceAll('__SITE_URL__', siteUrl)
          .replaceAll('__OG_IMAGE__', ogImage)
          .replaceAll('__LOGO_URL__', logoUrl);
      },
      closeBundle() {
        const dist = join(process.cwd(), 'dist');
        for (const file of ['robots.txt', 'sitemap.xml']) {
          const path = join(dist, file);
          if (!existsSync(path)) continue;
          writeFileSync(
            path,
            readFileSync(path, 'utf8').replaceAll('__SITE_URL__', siteUrl)
          );
        }
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
};
});

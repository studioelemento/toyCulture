import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = (env.VITE_SITE_URL || 'https://toyculture.in').replace(/\/$/, '');
  const ogImage =
    env.VITE_OG_IMAGE?.trim() || `${siteUrl}/og-share.png`;

  return {
  plugins: [
    react(),
    {
      name: 'inject-html-seo',
      transformIndexHtml(html) {
        return html
          .replaceAll('__SITE_URL__', siteUrl)
          .replaceAll('__OG_IMAGE__', ogImage);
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

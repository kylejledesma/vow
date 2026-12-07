import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: 'Party of Honor',
        short_name: 'Party of Honor',
        description: 'The single coordination hub for a wedding party.',
        theme_color: '#2F5D50',
        background_color: '#FAF8F5',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        navigateFallbackDenylist: [/^\/api/, /^\/uploads/],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /^\/api\/(events|people|announcements)/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'offline-read', networkTimeoutSeconds: 3 },
          },
        ],
      },
    }),
  ],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/socket.io': { target: 'http://localhost:3000', ws: true },
      '/uploads': 'http://localhost:3000',
      // The dev-only instant-login route (ENABLE_DEV_LOGIN) is meant to be opened
      // directly in the browser, e.g. http://localhost:5173/dev/login/alex, so it
      // needs forwarding too, not just the /api-prefixed routes. The server itself
      // only exposes it under /api/dev/login/:persona, so rewrite the path to match.
      '/dev': { target: 'http://localhost:3000', rewrite: (path) => `/api${path}` },
    },
  },
  build: {
    outDir: 'dist',
  },
});


import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),

    VitePWA({
      registerType: 'autoUpdate',

      includeAssets: [
        'assets/apple-touch-icon.png',
        'assets/favicon_img.png',
      ],

      manifest: {
        name: 'Sonexa Music',
        short_name: 'Sonexa',
        description: 'Your music, your world. Listen to music with Sonexa.',
        theme_color: '#130b24',
        background_color: '#130b24',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/',
        scope: '/',

        icons: [
          {
            src: '/assets/pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/assets/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: '/assets/pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
    }),
  ],

  // Prevent Vite from pre-bundling FFmpeg
  optimizeDeps: {
    exclude: ['@ffmpeg/ffmpeg'],
  },

  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,

    // Required for FFmpeg SharedArrayBuffer support
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
     'Cross-Origin-Embedder-Policy': 'credentialless',
    },
  },
});

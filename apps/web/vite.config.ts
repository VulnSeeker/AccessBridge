import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: 'AccessBridge',
        short_name: 'AccessBridge',
        description: 'Offline-first infrastructure',
        theme_color: '#4F46E5',
        background_color: '#ffffff',
        display: 'standalone',
      }
    })
  ],
  server: {
    port: 5173,
  }
});

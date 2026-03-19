import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// PWA plugin is intentionally excluded in dev to prevent startup crashes.
// Add it back only for production builds if needed.

export default defineConfig({
  plugins: [
    react(),
  ],
  build: {
    target: 'esnext',
    sourcemap: true,
  },
});

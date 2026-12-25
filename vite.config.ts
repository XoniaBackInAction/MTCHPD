import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // public/ is nog de oude homepage die server.js doorgeeft (tot F0-3); niet meenemen in de build.
  publicDir: false,
  build: { outDir: 'dist' },
});

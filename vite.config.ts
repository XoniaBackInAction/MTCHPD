import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Alle bestanden van de site staan in src/; er is geen aparte map met losse bestanden.
  publicDir: false,
  build: { outDir: 'dist', rollupOptions: { input: ['index.html', 'geschikt.html'] } },
  test: { globalSetup: ['test/build-site.js'] },
});

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base ensures GitHub Pages works at https://<user>.github.io/<repo>/
  // as well as custom domains and local preview.
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});

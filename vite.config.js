import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base ('./') so the built assets resolve correctly on GitHub Pages
// from any sub-path (e.g. https://user.github.io/repo/) without extra config.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});

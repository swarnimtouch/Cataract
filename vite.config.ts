import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base './' produces a build that works from any folder or sub-path
// (website embed, landing page, or a kiosk serving files locally).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});

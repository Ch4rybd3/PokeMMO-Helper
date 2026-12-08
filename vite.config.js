import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const API = process.env.API_URL || `http://127.0.0.1:${process.env.API_PORT || 8787}`;

export default defineConfig({
  plugins: [svelte()],
  server: {
    proxy: { '/api': { target: API, changeOrigin: false } },
  },
});

import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Relative base so the build works on GitHub Pages (/PokeMMO-Helper/) and locally.
export default defineConfig({
  base: './',
  plugins: [svelte()],
});

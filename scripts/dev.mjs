#!/usr/bin/env node
// Development: API server (auto-restart on change) + Vite dev server (proxying /api to it).
// API port: API_PORT (default 8787). Vite keeps its own port (5173).
import { spawn } from 'node:child_process';

const API_PORT = process.env.API_PORT || '8787';
const procs = [
  spawn(process.execPath, ['--watch-path=server', 'server/index.mjs'], {
    stdio: 'inherit',
    env: { ...process.env, PORT: API_PORT, STATIC_DIR: process.env.STATIC_DIR || '.no-static' },
  }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort', ...process.argv.slice(2)], {
    stdio: 'inherit',
    env: { ...process.env, API_PORT },
  }),
];
const stop = () => {
  for (const p of procs) p.kill('SIGTERM');
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
for (const p of procs) p.on('exit', (code) => code && stop());

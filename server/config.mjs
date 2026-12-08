// Server configuration — everything comes from environment variables (see .env.example).
import path from 'node:path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');

const env = process.env;
const abs = (p) => path.resolve(ROOT, p);

export const CONFIG = {
  host: env.HOST || '0.0.0.0',
  port: +(env.PORT || 8787),
  // SQLite database (users, sessions, guides).
  dbFile: abs(env.DB_FILE || 'var/pmh.sqlite'),
  // Game data + sprites produced by the dump importer, served at /data and /sprites.
  assetsDir: abs(env.ASSETS_DIR || 'public'),
  // Built front-end (vite build). Missing in dev: Vite serves the front-end itself.
  staticDir: abs(env.STATIC_DIR || 'dist'),
  // Temporary uploads (dump.zip).
  tmpDir: abs(env.TMP_DIR || 'var/tmp'),
  // Trust X-Forwarded-For / CF-Connecting-IP / X-Forwarded-Proto (set to 1 behind Cloudflare Tunnel or a reverse proxy).
  trustProxy: env.TRUST_PROXY === '1',
  // Force the Secure flag on the session cookie (auto-enabled when the request came over https via a trusted proxy).
  secureCookie: env.COOKIE_SECURE === '1',
  sessionDays: +(env.SESSION_DAYS || 30),
  maxDumpMb: +(env.MAX_DUMP_MB || 1024),
};

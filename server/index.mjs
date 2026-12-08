#!/usr/bin/env node
// PokeMMO Helper server: REST API + static front-end + game data.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { CONFIG } from './config.mjs';
import { db } from './db.mjs';
import { send, HttpError, parseCookies, serveFile } from './http.mjs';
import { COOKIE, sessionUser } from './auth.mjs';
import { api } from './routes.mjs';

// First start of a fresh volume: seed game data from the build.
for (const d of ['data', 'sprites']) {
  const dst = path.join(CONFIG.assetsDir, d);
  const src = path.join(CONFIG.staticDir, d);
  if (!fs.existsSync(dst) && fs.existsSync(src)) {
    fs.cpSync(src, dst, { recursive: true });
    console.log(`Seeded ${dst} from the build`);
  }
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'DENY',
  'content-security-policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' https://pokepast.es",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
  ].join('; '),
};

/** Reject cross-site writes: the Origin header, when present, must match the Host. */
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const host = (CONFIG.trustProxy && req.headers['x-forwarded-host']) || req.headers.host;
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

async function handleApi(req, res, url) {
  const m = api.match(req.method, url.pathname);
  if (!m) return send(res, 404, { error: 'Not found' });
  if (m.notAllowed) return send(res, 405, { error: 'Method not allowed' });
  if (req.method !== 'GET' && !sameOrigin(req)) return send(res, 403, { error: 'Cross-origin request refused' });
  const cookies = parseCookies(req);
  const cookieOut = [];
  const ctx = {
    req,
    res,
    url,
    params: m.params,
    token: cookies[COOKIE],
    user: sessionUser(cookies[COOKIE]),
    status: 200,
    setCookie: (c) => cookieOut.push(c),
  };
  try {
    const out = await m.handler(ctx);
    send(res, ctx.status, out ?? { ok: true }, cookieOut.length ? { 'set-cookie': cookieOut } : {});
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { error: e.message });
    console.error(e);
    send(res, 500, { error: 'Internal error' });
  }
}

function handleStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'Method not allowed');
  let p = decodeURIComponent(url.pathname);
  if (p.startsWith('/data/') || p.startsWith('/sprites/')) {
    // game data may change after an import: always revalidate (ETag); sprites can be cached a little
    const cc = p.startsWith('/data/') ? 'no-cache' : 'public, max-age=3600';
    if (serveFile(req, res, CONFIG.assetsDir, p, cc) || serveFile(req, res, CONFIG.staticDir, p, cc)) return;
    return send(res, 404, 'Not found');
  }
  if (p === '/') p = '/index.html';
  const cc = p.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  if (serveFile(req, res, CONFIG.staticDir, p, cc)) return;
  // the app uses a hash router: anything else is the app shell
  if (!path.extname(p) && serveFile(req, res, CONFIG.staticDir, '/index.html', 'no-cache')) return;
  send(res, 404, 'Not found');
}

const server = http.createServer((req, res) => {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
  let url;
  try {
    url = new URL(req.url, 'http://x');
  } catch {
    return send(res, 400, 'Bad request');
  }
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  handleStatic(req, res, url);
});
server.requestTimeout = 0; // dump uploads can be long
server.headersTimeout = 60e3;

server.listen(CONFIG.port, CONFIG.host, () => {
  const users = db.prepare('SELECT COUNT(*) n FROM users').get().n;
  console.log(`PokeMMO Helper listening on http://${CONFIG.host}:${CONFIG.port}`);
  console.log(`  database: ${CONFIG.dbFile} (${users} user${users === 1 ? '' : 's'})`);
  console.log(`  assets:   ${CONFIG.assetsDir}`);
  console.log(`  front:    ${fs.existsSync(CONFIG.staticDir) ? CONFIG.staticDir : '(none — use Vite in dev)'}`);
  if (!users) console.log('  ⚠ No account yet: create the owner with  npm run user -- create <login> --role owner');
});

for (const sig of ['SIGINT', 'SIGTERM'])
  process.on(sig, () => {
    server.close();
    db.close();
    process.exit(0);
  });

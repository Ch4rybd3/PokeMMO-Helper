// REST API under /api.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { db, now } from './db.mjs';
import { CONFIG, ROOT } from './config.mjs';
import { createRouter, fail, readJson, cookieHeader, clientIp } from './http.mjs';
import {
  COOKIE, ROLES, LOGIN_RE, authenticate, createSession, destroySession, destroyUserSessions,
  hashPassword, verifyPassword, checkPassword, randomPassword, throttled, recordFailure, clearFailures,
} from './auth.mjs';

export const api = createRouter();

const canWrite = (u) => u && (u.role === 'owner' || u.role === 'editor');
const need = (ctx, test = (u) => !!u, msg = 'Not allowed') => {
  if (!ctx.user) fail(401, 'Login required');
  if (!test(ctx.user)) fail(403, msg);
  return ctx.user;
};
const isOwner = (u) => u?.role === 'owner';

// ---------------------------------------------------------------- session
api.get('/api/health', () => ({ ok: true }));

api.get('/api/me', (ctx) => ({ user: ctx.user }));

api.post('/api/auth/login', async (ctx) => {
  const ip = clientIp(ctx.req);
  if (throttled(ip)) fail(429, 'Too many attempts, try again in 15 minutes.');
  const { login, password } = await readJson(ctx.req);
  const u = await authenticate(login, password);
  if (!u) {
    recordFailure(ip);
    fail(401, 'Wrong login or password.');
  }
  clearFailures(ip);
  const token = createSession(u.id);
  ctx.setCookie(cookieHeader(ctx.req, COOKIE, token, CONFIG.sessionDays * 86400));
  return { user: { id: u.id, login: u.login, role: u.role } };
});

api.post('/api/auth/logout', (ctx) => {
  destroySession(ctx.token);
  ctx.setCookie(cookieHeader(ctx.req, COOKIE, '', 0));
  return { ok: true };
});

api.post('/api/me/password', async (ctx) => {
  const u = need(ctx);
  const { current, next } = await readJson(ctx.req);
  const row = db.prepare('SELECT pass FROM users WHERE id = ?').get(u.id);
  if (!(await verifyPassword(current, row.pass))) fail(400, 'Current password is wrong.');
  const err = checkPassword(next);
  if (err) fail(400, err);
  db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hashPassword(next), u.id);
  // log out every other device
  destroyUserSessions(u.id);
  const token = createSession(u.id);
  ctx.setCookie(cookieHeader(ctx.req, COOKIE, token, CONFIG.sessionDays * 86400));
  return { ok: true };
});

// ---------------------------------------------------------------- guides
const newId = () => crypto.randomBytes(6).toString('base64url');

function summarize(blocks) {
  return blocks
    .filter((b) => b.kind === 'paste' && Array.isArray(b.mons))
    .flatMap((b) => b.mons.map((m) => ({ s: String(m.species || ''), sh: !!m.shiny })))
    .slice(0, 12);
}

function validGuide(body) {
  const title = String(body.title ?? '').trim().slice(0, 200);
  if (!Array.isArray(body.blocks)) fail(400, 'blocks must be an array');
  if (body.blocks.length > 500) fail(400, 'Too many blocks');
  for (const b of body.blocks) {
    if (!b || typeof b !== 'object' || !['text', 'paste'].includes(b.kind)) fail(400, 'Invalid block');
  }
  const blocks = JSON.stringify(body.blocks);
  if (blocks.length > 3 * 1024 * 1024) fail(413, 'Guide too large');
  return { title, blocks, mons: JSON.stringify(summarize(body.blocks)) };
}

const GUIDE_COLS = `g.id, g.title, g.mons, g.published, g.created, g.updated, g.author_id, u.login author, u.role author_role`;
const rowSummary = (r) => ({
  id: r.id,
  title: r.title,
  mons: JSON.parse(r.mons),
  published: !!r.published,
  created: r.created,
  updated: r.updated,
  author: r.author ? { login: r.author, role: r.author_role } : null,
  authorId: r.author_id,
});
const canEdit = (u, g) => isOwner(u) || (u?.role === 'editor' && g.author_id === u.id);

api.get('/api/guides', (ctx) => {
  const u = ctx.user;
  // visitors see published guides; writers also see their own unpublished ones (owner sees all)
  const rows = isOwner(u)
    ? db.prepare(`SELECT ${GUIDE_COLS} FROM guides g LEFT JOIN users u ON u.id = g.author_id ORDER BY g.updated DESC`).all()
    : canWrite(u)
      ? db.prepare(`SELECT ${GUIDE_COLS} FROM guides g LEFT JOIN users u ON u.id = g.author_id WHERE g.published = 1 OR g.author_id = ? ORDER BY g.updated DESC`).all(u.id)
      : db.prepare(`SELECT ${GUIDE_COLS} FROM guides g LEFT JOIN users u ON u.id = g.author_id WHERE g.published = 1 ORDER BY g.updated DESC`).all();
  return rows.map(rowSummary);
});

function getGuide(id) {
  return db.prepare(`SELECT ${GUIDE_COLS}, g.blocks FROM guides g LEFT JOIN users u ON u.id = g.author_id WHERE g.id = ?`).get(id);
}

api.get('/api/guides/:id', (ctx) => {
  const g = getGuide(ctx.params.id);
  if (!g || (!g.published && !canEdit(ctx.user, g))) fail(404, 'Guide not found');
  return { ...rowSummary(g), blocks: JSON.parse(g.blocks), canEdit: canEdit(ctx.user, g) };
});

api.post('/api/guides', async (ctx) => {
  const u = need(ctx, canWrite, 'Only editors can create guides');
  const body = await readJson(ctx.req);
  const v = validGuide(body);
  const id = newId();
  const t = now();
  db.prepare('INSERT INTO guides (id, title, blocks, mons, author_id, published, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, v.title, v.blocks, v.mons, u.id, body.published ? 1 : 0, t, t,
  );
  return { id, updated: t };
});

api.put('/api/guides/:id', async (ctx) => {
  need(ctx, canWrite);
  const g = getGuide(ctx.params.id);
  if (!g) fail(404, 'Guide not found');
  if (!canEdit(ctx.user, g)) fail(403, 'Not your guide');
  const body = await readJson(ctx.req);
  const t = now();
  if (body.blocks !== undefined) {
    const v = validGuide(body);
    db.prepare('UPDATE guides SET title = ?, blocks = ?, mons = ?, updated = ? WHERE id = ?').run(v.title, v.blocks, v.mons, t, g.id);
  }
  if (body.published !== undefined) db.prepare('UPDATE guides SET published = ? WHERE id = ?').run(body.published ? 1 : 0, g.id);
  return { id: g.id, updated: t };
});

api.delete('/api/guides/:id', (ctx) => {
  need(ctx, canWrite);
  const g = getGuide(ctx.params.id);
  if (!g) fail(404, 'Guide not found');
  if (!canEdit(ctx.user, g)) fail(403, 'Not your guide');
  db.prepare('DELETE FROM guides WHERE id = ?').run(g.id);
  return { ok: true };
});

// ---------------------------------------------------------------- users (owner only)
const userRow = (r) => ({ id: r.id, login: r.login, role: r.role, created: r.created, lastLogin: r.last_login, guides: r.guides ?? 0 });
const ownerCount = () => db.prepare(`SELECT COUNT(*) n FROM users WHERE role = 'owner'`).get().n;

api.get('/api/admin/users', (ctx) => {
  need(ctx, isOwner);
  return db
    .prepare('SELECT u.*, (SELECT COUNT(*) FROM guides g WHERE g.author_id = u.id) guides FROM users u ORDER BY u.created')
    .all()
    .map(userRow);
});

api.post('/api/admin/users', async (ctx) => {
  need(ctx, isOwner);
  const { login, role = 'user', password } = await readJson(ctx.req);
  if (!LOGIN_RE.test(login || '')) fail(400, 'Login: 3–24 characters, letters, digits, _ . -');
  if (!ROLES.includes(role)) fail(400, 'Invalid role');
  if (db.prepare('SELECT 1 FROM users WHERE login = ?').get(login)) fail(409, 'This login already exists');
  const pw = password || randomPassword();
  const err = checkPassword(pw);
  if (err) fail(400, err);
  const r = db.prepare('INSERT INTO users (login, pass, role, created) VALUES (?, ?, ?, ?)').run(login, await hashPassword(pw), role, now());
  return { id: Number(r.lastInsertRowid), password: password ? undefined : pw };
});

api.patch('/api/admin/users/:id', async (ctx) => {
  const me = need(ctx, isOwner);
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(+ctx.params.id);
  if (!target) fail(404, 'User not found');
  const body = await readJson(ctx.req);
  const out = {};
  if (body.role !== undefined && body.role !== target.role) {
    if (!ROLES.includes(body.role)) fail(400, 'Invalid role');
    if (target.role === 'owner' && ownerCount() <= 1) fail(400, 'There must be at least one owner');
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(body.role, target.id);
  }
  if (body.resetPassword) {
    if (target.id === me.id) fail(400, 'Use “change my password” for your own account');
    const pw = randomPassword();
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hashPassword(pw), target.id);
    destroyUserSessions(target.id);
    out.password = pw;
  }
  return { ok: true, ...out };
});

api.delete('/api/admin/users/:id', (ctx) => {
  const me = need(ctx, isOwner);
  const id = +ctx.params.id;
  if (id === me.id) fail(400, 'You cannot delete your own account');
  const target = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  if (!target) fail(404, 'User not found');
  if (target.role === 'owner' && ownerCount() <= 1) fail(400, 'There must be at least one owner');
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
  return { ok: true };
});

// ---------------------------------------------------------------- dump import (owner only)
const job = { running: false, ok: null, log: '', started: null, finished: null, by: null };

api.get('/api/admin/import', (ctx) => {
  need(ctx, isOwner);
  return job;
});

api.post('/api/admin/import', async (ctx) => {
  const me = need(ctx, isOwner);
  if (job.running) fail(409, 'An import is already running');
  const len = +(ctx.req.headers['content-length'] || 0);
  if (len > CONFIG.maxDumpMb * 1048576) fail(413, `dump.zip larger than ${CONFIG.maxDumpMb} MB`);
  fs.mkdirSync(CONFIG.tmpDir, { recursive: true });
  const file = path.join(CONFIG.tmpDir, `dump-${Date.now()}.zip`);
  let size = 0;
  const limit = CONFIG.maxDumpMb * 1048576;
  ctx.req.on('data', (c) => {
    size += c.length;
    if (size > limit) ctx.req.destroy(new Error('too large'));
  });
  try {
    await pipeline(ctx.req, fs.createWriteStream(file));
  } catch {
    fs.rmSync(file, { force: true });
    fail(413, 'Upload failed or too large');
  }
  const head = Buffer.alloc(4);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, head, 0, 4, 0);
  fs.closeSync(fd);
  if (head.readUInt32LE(0) !== 0x04034b50) {
    fs.rmSync(file, { force: true });
    fail(400, 'Not a zip file');
  }

  Object.assign(job, { running: true, ok: null, log: `Received ${(size / 1048576).toFixed(1)} MB\n`, started: now(), finished: null, by: me.login });
  const child = spawn(process.execPath, [path.join(ROOT, 'scripts/import-dump.mjs'), file, '--out', CONFIG.assetsDir], { cwd: ROOT });
  const onData = (d) => {
    job.log += d.toString();
    if (job.log.length > 50000) job.log = job.log.slice(-50000);
  };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);
  child.on('close', (code) => {
    job.running = false;
    job.ok = code === 0;
    job.finished = now();
    fs.rmSync(file, { force: true });
  });
  ctx.status = 202;
  return job;
});

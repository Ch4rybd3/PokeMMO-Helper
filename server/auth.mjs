// Passwords (scrypt) and sessions (random token in an HttpOnly cookie, stored hashed).
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { db, now } from './db.mjs';
import { CONFIG } from './config.mjs';

const scrypt = promisify(crypto.scrypt);
const N = 16384, R = 8, P = 1, KEYLEN = 64;

export const ROLES = ['owner', 'editor', 'user'];
export const LOGIN_RE = /^[A-Za-z0-9_.-]{3,24}$/;

export function checkPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 10) return 'Password must be at least 10 characters.';
  if (pw.length > 200) return 'Password too long.';
  return null;
}

export async function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(pw.normalize('NFKC'), salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(pw, stored) {
  const [alg, n, r, p, salt, hash] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hash, 'base64');
  const key = await scrypt(String(pw).normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, { N: +n, r: +r, p: +p });
  return crypto.timingSafeEqual(key, expected);
}
// Used to spend the same time when the login does not exist.
const DUMMY = await hashPassword(crypto.randomBytes(12).toString('hex'));

export const randomPassword = () => crypto.randomBytes(12).toString('base64url');

// ---------------------------------------------------------------- sessions
export const COOKIE = 'pmh_session';
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url');
  const t = now();
  db.prepare('INSERT INTO sessions (id, user_id, created, expires) VALUES (?, ?, ?, ?)').run(sha(token), userId, t, t + CONFIG.sessionDays * 864e5);
  db.prepare('UPDATE users SET last_login = ? WHERE id = ?').run(t, userId);
  return token;
}

export function sessionUser(token) {
  if (!token) return null;
  const row = db
    .prepare('SELECT s.id sid, s.expires, u.id, u.login, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?')
    .get(sha(token));
  if (!row) return null;
  const t = now();
  if (row.expires < t) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.sid);
    return null;
  }
  // sliding expiration, refreshed at most once a day
  const full = t + CONFIG.sessionDays * 864e5;
  if (full - row.expires > 864e5) db.prepare('UPDATE sessions SET expires = ? WHERE id = ?').run(full, row.sid);
  return { id: row.id, login: row.login, role: row.role };
}

export const destroySession = (token) => token && db.prepare('DELETE FROM sessions WHERE id = ?').run(sha(token));
export const destroyUserSessions = (userId) => db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
export const purgeSessions = () => db.prepare('DELETE FROM sessions WHERE expires < ?').run(now());

export async function authenticate(login, password) {
  const u = db.prepare('SELECT * FROM users WHERE login = ?').get(String(login || ''));
  const ok = await verifyPassword(password, u ? u.pass : DUMMY);
  return ok && u ? u : null;
}

// ---------------------------------------------------------------- login throttling (per IP, in memory)
const attempts = new Map();
const WINDOW = 15 * 60e3, MAX = 10;
export function throttled(ip) {
  const a = attempts.get(ip);
  if (!a || a.reset < now()) return false;
  return a.n >= MAX;
}
export function recordFailure(ip) {
  const a = attempts.get(ip);
  if (!a || a.reset < now()) attempts.set(ip, { n: 1, reset: now() + WINDOW });
  else a.n++;
}
export const clearFailures = (ip) => attempts.delete(ip);
setInterval(() => {
  for (const [k, a] of attempts) if (a.reset < now()) attempts.delete(k);
  purgeSessions();
}, 10 * 60e3).unref();

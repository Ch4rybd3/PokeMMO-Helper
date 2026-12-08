#!/usr/bin/env node
// Account management from the command line (works on the server / inside Docker).
//   npm run user -- list
//   npm run user -- create <login> [--role owner|editor|user]   (asks for the password)
//   npm run user -- passwd <login>
//   npm run user -- role <login> <owner|editor|user>
//   npm run user -- delete <login>
// The password can also be given through the PMH_PASSWORD environment variable (non-interactive).
import readline from 'node:readline';
import { db, now } from './db.mjs';
import { ROLES, LOGIN_RE, hashPassword, checkPassword, destroyUserSessions } from './auth.mjs';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (name, def) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : def;
};
const die = (msg) => {
  console.error(msg);
  process.exit(1);
};

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) process.stdout.write(s);
    };
    rl.question(question, (a) => {
      rl.close();
      process.stdout.write('\n');
      resolve(a);
    });
  });
}

async function readPassword() {
  if (process.env.PMH_PASSWORD) return process.env.PMH_PASSWORD;
  if (!process.stdin.isTTY) die('No TTY: set PMH_PASSWORD.');
  const a = await askHidden('Password (10+ chars): ');
  const b = await askHidden('Repeat password: ');
  if (a !== b) die('Passwords do not match.');
  return a;
}

const getUser = (login) => db.prepare('SELECT * FROM users WHERE login = ?').get(login) || die(`No user "${login}".`);

switch (cmd) {
  case 'list': {
    const rows = db.prepare('SELECT id, login, role, created, last_login FROM users ORDER BY id').all();
    if (!rows.length) console.log('(no users)');
    for (const r of rows)
      console.log(`${String(r.id).padStart(3)}  ${r.login.padEnd(24)} ${r.role.padEnd(7)} last login: ${r.last_login ? new Date(r.last_login).toISOString() : '-'}`);
    break;
  }
  case 'create': {
    const login = rest[0];
    const role = flag('role', 'user');
    if (!LOGIN_RE.test(login || '')) die('Login: 3–24 characters, letters, digits, _ . -');
    if (!ROLES.includes(role)) die(`Role must be one of ${ROLES.join(', ')}`);
    if (db.prepare('SELECT 1 FROM users WHERE login = ?').get(login)) die(`"${login}" already exists.`);
    const pw = await readPassword();
    const err = checkPassword(pw);
    if (err) die(err);
    db.prepare('INSERT INTO users (login, pass, role, created) VALUES (?, ?, ?, ?)').run(login, await hashPassword(pw), role, now());
    console.log(`Created ${role} "${login}".`);
    break;
  }
  case 'passwd': {
    const u = getUser(rest[0]);
    const pw = await readPassword();
    const err = checkPassword(pw);
    if (err) die(err);
    db.prepare('UPDATE users SET pass = ? WHERE id = ?').run(await hashPassword(pw), u.id);
    destroyUserSessions(u.id);
    console.log(`Password of "${u.login}" changed (all sessions logged out).`);
    break;
  }
  case 'role': {
    const u = getUser(rest[0]);
    if (!ROLES.includes(rest[1])) die(`Role must be one of ${ROLES.join(', ')}`);
    db.prepare('UPDATE users SET role = ? WHERE id = ?').run(rest[1], u.id);
    console.log(`"${u.login}" is now ${rest[1]}.`);
    break;
  }
  case 'delete': {
    const u = getUser(rest[0]);
    db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    console.log(`Deleted "${u.login}".`);
    break;
  }
  default:
    console.log('Usage: npm run user -- <list | create <login> [--role owner|editor|user] | passwd <login> | role <login> <role> | delete <login>>');
}
db.close();

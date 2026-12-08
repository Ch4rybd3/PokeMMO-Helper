// Accounts. For now only OWNER accounts exist: a GitHub login listed in CONFIG.owners whose
// token can push to the site repository. Everybody else browses anonymously.
import { CONFIG } from '../config.js';
import { gh } from './github.js';

const KEY = 'pmh.auth.v1';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch {
    return null;
  }
}

// { login, avatar, role: 'owner', token }
export const auth = $state({ user: load() });

function persist() {
  try {
    if (auth.user) localStorage.setItem(KEY, JSON.stringify(auth.user));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const isOwner = () => auth.user?.role === 'owner';
export const isOwnerLogin = (login) => CONFIG.owners.some((o) => o.toLowerCase() === String(login || '').toLowerCase());

export async function login(token) {
  token = token.trim();
  const me = await gh(token, '/user');
  if (!isOwnerLogin(me.login)) throw new Error(`"${me.login}" has no account on this site yet.`);
  const repo = await gh(token, `/repos/${CONFIG.repo}`);
  if (!repo?.permissions?.push) throw new Error('This token cannot write to the repository (needs Contents: read & write).');
  auth.user = { login: me.login, avatar: me.avatar_url, role: 'owner', token };
  persist();
  return auth.user;
}

export function logout() {
  auth.user = null;
  persist();
}

// Accounts: session cookie handled by the server. Roles: owner (everything), editor (publishes guides), user.
import { api } from './api.js';

export const auth = $state({ user: null, ready: false, offline: false });

export const isOwner = () => auth.user?.role === 'owner';
export const canWrite = () => auth.user?.role === 'owner' || auth.user?.role === 'editor';

export async function refreshMe() {
  try {
    auth.user = (await api('me')).user;
    auth.offline = false;
  } catch {
    auth.user = null;
    auth.offline = true;
  }
  auth.ready = true;
}
refreshMe();

export async function login(login, password) {
  auth.user = (await api('auth/login', { method: 'POST', body: { login, password } })).user;
  return auth.user;
}

export async function logout() {
  try {
    await api('auth/logout', { method: 'POST' });
  } finally {
    auth.user = null;
  }
}

export const changePassword = (current, next) => api('me/password', { method: 'POST', body: { current, next } });

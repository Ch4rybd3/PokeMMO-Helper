// Tiny GitHub REST client (used by the OWNER to publish content as commits).
import { CONFIG } from '../config.js';

const API = 'https://api.github.com';

export async function gh(token, path, { method = 'GET', body, raw = false } = {}) {
  const r = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  });
  if (r.status === 404 && method === 'GET') return null;
  if (!r.ok) {
    let msg = `${r.status}`;
    try {
      msg += ' ' + (await r.json()).message;
    } catch {
      /* ignore */
    }
    throw new Error(`GitHub: ${msg}`);
  }
  if (r.status === 204) return null;
  return raw ? r.text() : r.json();
}

/** Read a repo file (fresh, bypassing the Pages CDN). */
export async function readFile(token, path) {
  return gh(token, `/repos/${CONFIG.repo}/contents/${path}?ref=${CONFIG.branch}`, { raw: true });
}

/**
 * Commit several file changes at once.
 * @param {{ path: string, content?: string, delete?: boolean }[]} changes
 */
export async function commitFiles(token, message, changes) {
  const repo = `/repos/${CONFIG.repo}`;
  const ref = await gh(token, `${repo}/git/ref/heads/${CONFIG.branch}`);
  const parent = ref.object.sha;
  const commit = await gh(token, `${repo}/git/commits/${parent}`);
  const tree = await gh(token, `${repo}/git/trees`, {
    method: 'POST',
    body: {
      base_tree: commit.tree.sha,
      tree: changes.map((c) => (c.delete ? { path: c.path, mode: '100644', type: 'blob', sha: null } : { path: c.path, mode: '100644', type: 'blob', content: c.content })),
    },
  });
  const created = await gh(token, `${repo}/git/commits`, { method: 'POST', body: { message, tree: tree.sha, parents: [parent] } });
  await gh(token, `${repo}/git/refs/heads/${CONFIG.branch}`, { method: 'PATCH', body: { sha: created.sha } });
  return created.sha;
}

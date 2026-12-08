// Published guides: static JSON files in public/guides/ (served by GitHub Pages),
// written by the OWNER through GitHub commits.
import { CONFIG } from '../../config.js';
import { readFile, commitFiles } from '../../lib/github.js';

// Changes made in this session, shown before GitHub Pages redeploys (~1 min).
export const pending = $state({ index: null, guides: {} });

export async function loadIndex() {
  if (pending.index) return pending.index;
  try {
    const r = await fetch(`./guides/index.json?v=${Date.now()}`);
    return r.ok ? await r.json() : [];
  } catch {
    return [];
  }
}

export async function loadPublished(id) {
  if (pending.guides[id] !== undefined) return pending.guides[id];
  const r = await fetch(`./guides/${encodeURIComponent(id)}.json?v=${Date.now()}`);
  return r.ok ? r.json() : null;
}

const summary = (g) => ({
  id: g.id,
  title: g.title,
  author: g.author,
  updated: g.updated,
  mons: g.blocks
    .filter((b) => b.kind === 'paste')
    .flatMap((b) => b.mons.map((m) => ({ s: m.species, sh: !!m.shiny })))
    .slice(0, 12),
});

async function freshIndex(token) {
  const txt = await readFile(token, `${CONFIG.guidesDir}/index.json`);
  try {
    return txt ? JSON.parse(txt) : [];
  } catch {
    return [];
  }
}

/** Publish (create or update) a local draft. Returns the published id. */
export async function publishGuide(draft, user) {
  const id = draft.publishedId || draft.id;
  const g = { id, title: draft.title, author: user.login, updated: Date.now(), blocks: $state.snapshot(draft.blocks) };
  const index = (await freshIndex(user.token)).filter((e) => e.id !== id);
  index.unshift(summary(g));
  await commitFiles(user.token, `guide: publish "${g.title}"`, [
    { path: `${CONFIG.guidesDir}/${id}.json`, content: JSON.stringify(g, null, 1) },
    { path: `${CONFIG.guidesDir}/index.json`, content: JSON.stringify(index, null, 1) },
  ]);
  pending.index = index;
  pending.guides[id] = g;
  return id;
}

export async function unpublishGuide(id, user) {
  const index = (await freshIndex(user.token)).filter((e) => e.id !== id);
  await commitFiles(user.token, `guide: unpublish ${id}`, [
    { path: `${CONFIG.guidesDir}/${id}.json`, delete: true },
    { path: `${CONFIG.guidesDir}/index.json`, content: JSON.stringify(index, null, 1) },
  ]);
  pending.index = index;
  pending.guides[id] = null;
}

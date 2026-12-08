// Guides stored on the server. Writers (owner / editor) publish their local drafts there.
import { api } from '../../lib/api.js';

// bumped after every write so lists reload
export const serverRev = $state({ n: 0 });

export const listGuides = () => api('guides');
export const getGuide = (id) => api(`guides/${encodeURIComponent(id)}`);

/** Create or update the server copy of a local draft. */
export async function saveToServer(draft, published) {
  const body = { title: draft.title, blocks: $state.snapshot(draft.blocks), published };
  let r;
  if (draft.serverId) {
    try {
      r = await api(`guides/${encodeURIComponent(draft.serverId)}`, { method: 'PUT', body });
    } catch (e) {
      if (e.status !== 404) throw e;
      draft.serverId = null; // deleted on the server meanwhile: create it again
    }
  }
  r ||= await api('guides', { method: 'POST', body });
  draft.serverId = r.id;
  draft.serverPublished = !!published;
  draft.syncedAt = Date.now();
  serverRev.n++;
  return r.id;
}

export async function setPublished(id, published) {
  await api(`guides/${encodeURIComponent(id)}`, { method: 'PUT', body: { published } });
  serverRev.n++;
}

export async function deleteFromServer(id) {
  await api(`guides/${encodeURIComponent(id)}`, { method: 'DELETE' });
  serverRev.n++;
}

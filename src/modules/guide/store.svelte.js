// Guides are stored locally in the browser (no backend). Share via compressed URL or JSON export.
import LZ from 'lz-string';
import { uid } from '../../lib/showdown.js';

const KEY = 'pmh.guides.v1';

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export const guides = $state(load());

$effect.root(() => {
  $effect(() => {
    const json = JSON.stringify(guides);
    try {
      localStorage.setItem(KEY, json);
    } catch {
      /* quota / private mode */
    }
  });
});

export function newGuide(title = '') {
  const g = {
    id: uid(),
    title,
    updated: Date.now(),
    blocks: [{ id: uid(), kind: 'text', md: '' }],
  };
  guides.unshift(g);
  return g;
}

export function addGuide(g) {
  const copy = { ...structuredClone($state.snapshot(g)), id: uid(), updated: Date.now() };
  guides.unshift(copy);
  return copy;
}

export function removeGuide(id) {
  const i = guides.findIndex((g) => g.id === id);
  if (i >= 0) guides.splice(i, 1);
}

export const encodeGuide = (g) => LZ.compressToEncodedURIComponent(JSON.stringify($state.snapshot(g)));
export function decodeGuide(s) {
  try {
    const g = JSON.parse(LZ.decompressFromEncodedURIComponent(s));
    return g && Array.isArray(g.blocks) ? g : null;
  } catch {
    return null;
  }
}

export function downloadJson(g) {
  const blob = new Blob([JSON.stringify($state.snapshot(g), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(g.title || 'guide').replace(/[^\w-]+/g, '_')}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

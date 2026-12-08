// Data loading (static JSON produced by scripts/import-dump.mjs), cached.
const cache = new Map();

export function loadJson(rel) {
  if (!cache.has(rel)) {
    cache.set(
      rel,
      fetch(`./data/${rel}`).then((r) => {
        if (!r.ok) throw new Error(`Failed to load ${rel}: ${r.status}`);
        return r.json();
      }),
    );
  }
  return cache.get(rel);
}

export const toId = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    .replace(/[^a-z0-9]/g, '');

let corePromise;
/** pokedex + moves + items + meta, with lookup indexes. */
export function loadCore() {
  corePromise ||= Promise.all([loadJson('pokedex.json'), loadJson('moves.json'), loadJson('items.json'), loadJson('meta.json')]).then(
    ([dex, moves, items, meta]) => {
      const dexById = new Map(dex.map((p) => [p.id, p]));
      const dexByName = new Map();
      for (const p of dex) {
        if (!dexByName.has(toId(p.name))) dexByName.set(toId(p.name), p);
        if (!dexByName.has(p.sd)) dexByName.set(p.sd, p);
        if (!dexByName.has(toId(p.sd))) dexByName.set(toId(p.sd), p);
      }
      const movesById = new Map(moves.map((m) => [m.id, m]));
      const movesByName = new Map(moves.map((m) => [toId(m.name), m]));
      const itemsByName = new Map(items.list.map((i) => [toId(i.name), i]));
      const itemById = (id) => items.byId[id] || items.list.find((i) => i.id === id);
      const abilities = [...new Set(dex.flatMap((p) => p.abilities.filter(Boolean)))].sort();
      return {
        dex,
        moves,
        items: items.list,
        meta,
        dexById,
        dexByName,
        movesById,
        movesByName,
        itemsByName,
        itemById,
        abilities,
        species: (name) => dexByName.get(toId(name)),
        move: (name) => movesByName.get(toId(name)),
        item: (name) => itemsByName.get(toId(name)),
      };
    },
  );
  return corePromise;
}

export const loadRegion = (file) => loadJson(`encounters/${file}`);

// Shared Pokémon helpers: types, stats, natures, sprites, wild movesets.
export const TYPE_COLORS = {
  Normal: '#9fa19f',
  Fire: '#e62829',
  Water: '#2980ef',
  Electric: '#fac000',
  Grass: '#3fa129',
  Ice: '#3dcef3',
  Fighting: '#ff8000',
  Poison: '#9141cb',
  Ground: '#915121',
  Flying: '#81b9ef',
  Psychic: '#ef4179',
  Bug: '#91a119',
  Rock: '#afa981',
  Ghost: '#704170',
  Dragon: '#5060e1',
  Dark: '#624d4e',
  Steel: '#60a1b8',
};
export const TYPES = Object.keys(TYPE_COLORS);

export const STATS = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'];
export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

// [name, plus stat index, minus stat index] (index into STATS; equal = neutral)
export const NATURES = [
  ['Hardy', 1, 1], ['Lonely', 1, 2], ['Brave', 1, 5], ['Adamant', 1, 3], ['Naughty', 1, 4],
  ['Bold', 2, 1], ['Docile', 2, 2], ['Relaxed', 2, 5], ['Impish', 2, 3], ['Lax', 2, 4],
  ['Timid', 5, 1], ['Hasty', 5, 2], ['Serious', 5, 5], ['Jolly', 5, 3], ['Naive', 5, 4],
  ['Modest', 3, 1], ['Mild', 3, 2], ['Quiet', 3, 5], ['Bashful', 3, 3], ['Rash', 3, 4],
  ['Calm', 4, 1], ['Gentle', 4, 2], ['Sassy', 4, 5], ['Careful', 4, 3], ['Quirky', 4, 4],
];
export const natureOf = (name) => NATURES.find((n) => n[0].toLowerCase() === String(name || '').toLowerCase());
export const natureLabel = (n) => (n[1] === n[2] ? n[0] : `${n[0]} (+${STATS[n[1]]} −${STATS[n[2]]})`);

export function calcStats(base, { level = 50, evs = [0, 0, 0, 0, 0, 0], ivs = [31, 31, 31, 31, 31, 31], nature } = {}) {
  const nat = natureOf(nature);
  return base.map((b, i) => {
    const core = Math.floor(((2 * b + (ivs[i] ?? 31) + Math.floor((evs[i] ?? 0) / 4)) * level) / 100);
    if (i === 0) return b === 1 ? 1 : core + level + 10;
    let v = core + 5;
    if (nat && nat[1] !== nat[2]) {
      if (nat[1] === i) v = Math.floor(v * 1.1);
      if (nat[2] === i) v = Math.floor(v * 0.9);
    }
    return v;
  });
}

// Gen 5 type chart: attacking type → { defending type: multiplier }
const CHART = {
  Normal: { Rock: 0.5, Ghost: 0, Steel: 0.5 },
  Fire: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 2, Bug: 2, Rock: 0.5, Dragon: 0.5, Steel: 2 },
  Water: { Fire: 2, Water: 0.5, Grass: 0.5, Ground: 2, Rock: 2, Dragon: 0.5 },
  Electric: { Water: 2, Electric: 0.5, Grass: 0.5, Ground: 0, Flying: 2, Dragon: 0.5 },
  Grass: { Fire: 0.5, Water: 2, Grass: 0.5, Poison: 0.5, Ground: 2, Flying: 0.5, Bug: 0.5, Rock: 2, Dragon: 0.5, Steel: 0.5 },
  Ice: { Fire: 0.5, Water: 0.5, Grass: 2, Ice: 0.5, Ground: 2, Flying: 2, Dragon: 2, Steel: 0.5 },
  Fighting: { Normal: 2, Ice: 2, Poison: 0.5, Flying: 0.5, Psychic: 0.5, Bug: 0.5, Rock: 2, Ghost: 0, Dark: 2, Steel: 2 },
  Poison: { Grass: 2, Poison: 0.5, Ground: 0.5, Rock: 0.5, Ghost: 0.5, Steel: 0 },
  Ground: { Fire: 2, Electric: 2, Grass: 0.5, Poison: 2, Flying: 0, Bug: 0.5, Rock: 2, Steel: 2 },
  Flying: { Electric: 0.5, Grass: 2, Fighting: 2, Bug: 2, Rock: 0.5, Steel: 0.5 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Dark: 0, Steel: 0.5 },
  Bug: { Fire: 0.5, Grass: 2, Fighting: 0.5, Poison: 0.5, Flying: 0.5, Psychic: 2, Ghost: 0.5, Dark: 2, Steel: 0.5 },
  Rock: { Fire: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Flying: 2, Bug: 2, Steel: 0.5 },
  Ghost: { Normal: 0, Psychic: 2, Ghost: 2, Dark: 0.5, Steel: 0.5 },
  Dragon: { Dragon: 2, Steel: 0.5 },
  Dark: { Fighting: 0.5, Psychic: 2, Ghost: 2, Dark: 0.5, Steel: 0.5 },
  Steel: { Fire: 0.5, Water: 0.5, Electric: 0.5, Ice: 2, Rock: 2, Steel: 0.5 },
};
export const effectiveness = (atk, defTypes) => defTypes.reduce((m, d) => m * (CHART[atk]?.[d] ?? 1), 1);
export const weaknesses = (defTypes) => Object.fromEntries(TYPES.map((t) => [t, effectiveness(t, defTypes)]));

// Sprites: animated gen 5 gifs from Pokémon Showdown, fallback to the dump PNGs.
export function spriteUrls(p, { shiny = false, animated = true } = {}) {
  const local = `./sprites/front${shiny ? '-shiny' : ''}/${p.id}.png`;
  const icon = `./sprites/icons${shiny ? '-shiny' : ''}/${p.id}.png`;
  const urls = [];
  if (animated && p.sd) urls.push(`https://play.pokemonshowdown.com/sprites/gen5ani${shiny ? '-shiny' : ''}/${p.sd}.gif`);
  urls.push(local, icon);
  return urls;
}
export const iconUrl = (p, shiny = false) => `./sprites/icons${shiny ? '-shiny' : ''}/${p.id}.png`;
export const itemIconUrl = (item) => (item ? `./sprites/items/${item.icon}.png` : '');

/**
 * Moves a wild Pokémon knows at `level`: the last 4 distinct level-up moves learned at or below it.
 * `lv` is the pokedex learnset [[level, moveId], ...] sorted by level.
 */
export function wildMoveset(lv, level) {
  const learned = [];
  for (const [l, id] of lv) {
    if (l > level) break;
    const i = learned.indexOf(id);
    if (i >= 0) learned.splice(i, 1);
    learned.push(id);
  }
  return learned.slice(-4);
}

/** Moveset over a level range → [{ id, always }] (always = known at every level of the range). */
export function wildMovesetRange(lv, min, max) {
  const count = new Map();
  const span = Math.min(max - min + 1, 100);
  for (let L = min; L < min + span; L++) for (const id of wildMoveset(lv, L)) count.set(id, (count.get(id) || 0) + 1);
  return [...count.entries()].map(([id, n]) => ({ id, always: n === span }));
}

export const genderLabel = (g) => (g === 255 ? '⚲' : g === 0 ? '♂ 100%' : g === 254 ? '♀ 100%' : `♂ ${Math.round((1 - g / 256) * 1000) / 10}%`);
export const fmtMoney = (n) => '$' + Math.round(n).toLocaleString('en-US');

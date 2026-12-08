// Pokédex helpers: generations, evolution methods, egg group labels.
export const GENS = [
  [1, 1, 151],
  [2, 152, 251],
  [3, 252, 386],
  [4, 387, 493],
  [5, 494, 649],
];
export const genOf = (id) => (GENS.find(([, a, b]) => id >= a && id <= b) || [0])[0];
export const total = (p) => p.stats.reduce((s, v) => s + v, 0);
export const eggLabel = (g) => g.replace(/\b\w/g, (c) => c.toUpperCase());

export function evoLabel(e, core) {
  const item = () => core.itemById(e.val)?.name || `#${e.val}`;
  const move = () => core.movesById.get(e.val)?.name || `#${e.val}`;
  switch (e.type) {
    case 'LEVEL':
      return `Lv. ${e.val}`;
    case 'ITEM':
      return item();
    case 'ITEM_MALE':
      return `${item()} (♂)`;
    case 'ITEM_FEMALE':
      return `${item()} (♀)`;
    case 'HAPPINESS':
      return 'Friendship';
    case 'HAPPINESS_DAY':
      return 'Friendship (day)';
    case 'HAPPINESS_NIGHT':
      return 'Friendship (night)';
    case 'TRADE':
      return 'Trade';
    case 'TRADE_WITH_ITEM':
      return `Trade + ${item()}`;
    case 'TRADE_FOR_OPPOSITE':
      return 'Trade (Karrablast ↔ Shelmet)';
    case 'LEVEL_WITH_SKILL':
      return `Level up knowing ${move()}`;
    case 'LEVEL_ITEM_DAY':
      return `${item()} held, level up (day)`;
    case 'LEVEL_ITEM_NIGHT':
      return `${item()} held, level up (night)`;
    case 'LEVEL_LOCATION_1':
      return 'Level up near magnetic field';
    case 'LEVEL_LOCATION_2':
      return 'Level up near Moss Rock';
    case 'LEVEL_LOCATION_3':
      return 'Level up near Ice Rock';
    case 'LEVEL_FEMALE':
      return `Lv. ${e.val} (♀)`;
    case 'LEVEL_MALE':
      return `Lv. ${e.val} (♂)`;
    case 'ATK_GREATER_THAN_DEF':
      return `Lv. ${e.val}, Atk > Def`;
    case 'ATK_LESS_THAN_DEF':
      return `Lv. ${e.val}, Atk < Def`;
    case 'ATK_EQUAL_TO_DEF':
      return `Lv. ${e.val}, Atk = Def`;
    case 'PERSONALITY_HIGH':
    case 'PERSONALITY_LOW':
      return `Lv. ${e.val} (random)`;
    case 'ALLOW_MONSTER_CREATION':
      return `Lv. ${e.val}`;
    case 'CREATE_EXTRA_MONSTER':
      return `Lv. ${e.val}, free slot + Poké Ball`;
    case 'MAX_BEAUTY':
      return `Max Beauty (${e.val})`;
    case 'LEVEL_WITH_MONSTER':
      return `Level up with ${core.dexById.get(e.val)?.name || '#' + e.val} in party`;
    default:
      return e.type;
  }
}

/** Root of the evolution family. */
export function familyRoot(p, core) {
  let cur = p;
  let guard = 0;
  while (cur.pre && guard++ < 5) cur = core.dexById.get(cur.pre);
  return cur;
}

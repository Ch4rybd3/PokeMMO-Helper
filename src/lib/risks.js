// Shiny-hunting risk lists — based on the original NoMoreLostShinies tool, extended.
// Keys are normalized ids (lowercase alphanumerics), values = { cat, tip }.
// Edit freely: this is the place to tune what NoMoreLostShinies flags.
import { toId } from './data.js';

const DAMP = 'Damp (Quagsire / Parasect / Poliwrath)';
const RECOIL = 'Magic Guard + Skill Swap (Sigilyph), Ghost type, or Heal Pulse';
const RAMPAGE = 'Skill Swap + Own Tempo (Spinda), or Heal Pulse';

const moves = {
  selfdestruct: ['selfko', DAMP],
  explosion: ['selfko', DAMP],
  memento: ['selfko', 'Imprison Memento'],
  healingwish: ['selfko', 'Imprison Healing Wish'],
  lunardance: ['selfko', 'Imprison Lunar Dance'],
  finalgambit: ['selfko', 'Ghost type'],
  takedown: ['recoil', RECOIL],
  doubleedge: ['recoil', RECOIL],
  submission: ['recoil', RECOIL],
  headcharge: ['recoil', RECOIL],
  bravebird: ['recoil', RECOIL],
  flareblitz: ['recoil', RECOIL],
  wildcharge: ['recoil', RECOIL],
  volttackle: ['recoil', RECOIL],
  headsmash: ['recoil', RECOIL],
  woodhammer: ['recoil', RECOIL],
  jumpkick: ['recoil', 'Magic Guard + Skill Swap (Sigilyph), No Guard Machamp, or Heal Pulse'],
  hijumpkick: ['recoil', 'Magic Guard + Skill Swap (Sigilyph), No Guard Machamp, or Heal Pulse'],
  thrash: ['rampage', RAMPAGE],
  outrage: ['rampage', RAMPAGE],
  petaldance: ['rampage', RAMPAGE],
  teeterdance: ['rampage', RAMPAGE],
  teleport: ['flee', 'Arena Trap Dugtrio (not vs Flying/Ghost), Mean Look, or Imprison'],
  roar: ['flee', 'Soundproof, or a higher-level Pokémon'],
  whirlwind: ['flee', 'Suction Cups, or a higher-level Pokémon'],
  dragontail: ['flee', 'Ghost-type (Circle Throw) / higher level, Suction Cups'],
  circlethrow: ['flee', 'Ghost type, or a higher-level Pokémon'],
  perishsong: ['ko', 'Soundproof + Skill Swap (Mr. Mime)'],
  destinybond: ['ko', 'Avoid attacking right after it used Destiny Bond'],
  grudge: ['ko', 'Imprison, or Leppa Berries in the bag'],
  curse: ['ko', 'Soak quickly (turn 1–2) — Ghost Curse drains its own HP'],
  followme: ['redirect', 'Extreme Speed on a faster Pokémon'],
  ragepowder: ['redirect', 'Extreme Speed on a faster Pokémon'],
  allyswitch: ['redirect', 'Extreme Speed on a faster Pokémon'],
  trick: ['item', "Don't send a Toxic Orb Breloom"],
  switcheroo: ['item', "Don't hold a harmful item"],
  transform: ['copy', 'Low-level mon without risky moves, 4 moves (Transform gives 5 PP each)'],
  sketch: ['copy', 'No risky move, or switch out turn 1 — no Substitute / Taunt'],
  soak: ['other', 'Water Absorb Jellicent'],
};

const abilities = {
  intimidate: 'Reactive Gas Wheezing',
  trace: "Zorua's Illusion can't be traced",
  reactivegas: 'Remove Damp, use fast Imprison / Selfdestruct (Smeargle, Drifblim)',
  arenatrap: 'Reactive Gas Wheezing, or Ghost type',
  shadowtag: 'Reactive Gas Wheezing, or Ghost type',
  forewarn: 'Reactive Gas Wheezing',
  illusion: 'Reactive Gas Wheezing',
  unnerve: 'Reactive Gas Wheezing',
  moldbreaker: 'Reactive Gas Wheezing',
  ironbarbs: 'Heal Pulse, or Trick if accuracy is good',
  roughskin: 'Heal Pulse, or non-contact False Swipe user',
  aftermath: 'Avoid contact KO risks — Damp also blocks it',
};

const items = {
  blacksludge: 'Trick it away in case of Soak',
  lifeorb: 'Trick it away before False Swiping',
  toxicorb: 'Trick it away in case of Soak',
  flameorb: 'Trick it away in case of Soak',
  stickybarb: 'Trick it away',
};

export const RISK_CATS = {
  selfko: { color: '#ff4d4f', key: 'risk.selfko' },
  recoil: { color: '#ff8c3a', key: 'risk.recoil' },
  rampage: { color: '#f5b400', key: 'risk.rampage' },
  flee: { color: '#c86bff', key: 'risk.flee' },
  ko: { color: '#ff4d9a', key: 'risk.ko' },
  redirect: { color: '#4fb3ff', key: 'risk.redirect' },
  item: { color: '#8fd14f', key: 'risk.item' },
  copy: { color: '#29c7ac', key: 'risk.copy' },
  other: { color: '#aaaaaa', key: 'risk.other' },
};

export const moveRisk = (name) => {
  const r = moves[toId(name)];
  return r ? { cat: r[0], tip: r[1] } : null;
};
export const abilityRisk = (name) => abilities[toId(name)] || null;
export const itemRisk = (name) => items[toId(name)] || null;

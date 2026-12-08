// Showdown / Pokepaste text format <-> guide Pokémon objects.
import { STATS } from './pokemon.js';

export const uid = () => Math.random().toString(36).slice(2, 10);

export function emptyMon(species = '') {
  return {
    uid: uid(),
    species,
    nickname: '',
    gender: '',
    item: '',
    ability: '',
    level: 50,
    shiny: false,
    nature: '',
    evs: [0, 0, 0, 0, 0, 0],
    ivs: [31, 31, 31, 31, 31, 31],
    moves: [[''], [''], [''], ['']], // each slot = list of alternatives
    option: '',
    notes: '',
  };
}

function parseSpread(str, def) {
  const out = [...def];
  for (const part of str.split('/')) {
    const m = part.trim().match(/^(\d+)\s+(\w+)/);
    if (!m) continue;
    const i = STATS.findIndex((s) => s.toLowerCase() === m[2].toLowerCase());
    if (i >= 0) out[i] = +m[1];
  }
  return out;
}

function parseMon(lines) {
  const mon = emptyMon();
  mon.moves = [];
  let first = lines[0];
  const at = first.lastIndexOf(' @ ');
  if (at >= 0) {
    mon.item = first.slice(at + 3).trim();
    first = first.slice(0, at);
  }
  first = first.trim();
  const g = first.match(/\s*\((M|F)\)$/);
  if (g) {
    mon.gender = g[1];
    first = first.slice(0, g.index).trim();
  }
  const ns = first.match(/^(.*?)\s*\(([^()]+)\)$/);
  if (ns && ns[1]) {
    mon.nickname = ns[1].trim();
    mon.species = ns[2].trim();
  } else mon.species = first;

  for (const raw of lines.slice(1)) {
    const l = raw.trim();
    let m;
    if (l.startsWith('-')) {
      mon.moves.push(
        l
          .slice(1)
          .split('/')
          .map((s) => s.trim())
          .filter(Boolean),
      );
    } else if ((m = l.match(/^Ability:\s*(.+)$/i))) mon.ability = m[1].trim();
    else if ((m = l.match(/^Level:\s*(\d+)/i))) mon.level = +m[1];
    else if ((m = l.match(/^Shiny:\s*(yes|true)/i))) mon.shiny = true;
    else if ((m = l.match(/^EVs:\s*(.+)$/i))) mon.evs = parseSpread(m[1], [0, 0, 0, 0, 0, 0]);
    else if ((m = l.match(/^IVs:\s*(.+)$/i))) mon.ivs = parseSpread(m[1], [31, 31, 31, 31, 31, 31]);
    else if ((m = l.match(/^(\w+)\s+Nature$/i))) mon.nature = m[1];
  }
  while (mon.moves.length < 4) mon.moves.push(['']);
  return mon;
}

/** Parse Showdown text → [{ name, mons }] (several teams when "=== [format] Name ===" headers are used). */
export function parseShowdown(text) {
  const teams = [];
  let cur = { name: '', mons: [] };
  let block = [];
  const flush = () => {
    if (block.length) cur.mons.push(parseMon(block));
    block = [];
  };
  for (const raw of text.replace(/\r/g, '').split('\n')) {
    const line = raw.replace(/\s+$/, '');
    const h = line.match(/^===\s*(?:\[[^\]]*\]\s*)?(.*?)\s*===$/);
    if (h) {
      flush();
      if (cur.mons.length || cur.name) teams.push(cur);
      cur = { name: h[1], mons: [] };
    } else if (!line.trim()) flush();
    else block.push(line);
  }
  flush();
  if (cur.mons.length || cur.name) teams.push(cur);
  return teams;
}

const spread = (vals, def) =>
  vals
    .map((v, i) => (v !== def ? `${v} ${STATS[i]}` : null))
    .filter(Boolean)
    .join(' / ');

export function monToText(m) {
  const lines = [];
  let head = m.nickname && m.nickname !== m.species ? `${m.nickname} (${m.species})` : m.species || '???';
  if (m.gender) head += ` (${m.gender})`;
  if (m.item) head += ` @ ${m.item}`;
  lines.push(head);
  if (m.ability) lines.push(`Ability: ${m.ability}`);
  if (m.level && m.level !== 100) lines.push(`Level: ${m.level}`);
  if (m.shiny) lines.push('Shiny: Yes');
  const ev = spread(m.evs, 0);
  if (ev) lines.push(`EVs: ${ev}`);
  if (m.nature) lines.push(`${m.nature} Nature`);
  const iv = spread(m.ivs, 31);
  if (iv) lines.push(`IVs: ${iv}`);
  for (const alts of m.moves) {
    const a = alts.filter(Boolean);
    if (a.length) lines.push(`- ${a.join(' / ')}`);
  }
  return lines.join('\n');
}

export const pasteToText = (paste) => paste.mons.map(monToText).join('\n\n');

export function guideToText(guide) {
  return guide.blocks
    .filter((b) => b.kind === 'paste')
    .map((b) => `=== ${b.name || 'Team'} ===\n\n${pasteToText(b)}`)
    .join('\n\n\n');
}

/** Import from pokepast.es link or raw text. */
export async function importPaste(input) {
  const url = input.trim().match(/^https?:\/\/pokepast\.es\/([a-z0-9]+)/i);
  if (url) {
    const r = await fetch(`https://pokepast.es/${url[1]}/json`);
    if (!r.ok) throw new Error(`pokepast.es: ${r.status}`);
    const j = await r.json();
    const teams = parseShowdown(j.paste || '');
    if (teams.length === 1 && !teams[0].name) teams[0].name = j.title || 'Pokepaste';
    return { teams, notes: j.notes || '' };
  }
  return { teams: parseShowdown(input), notes: '' };
}

#!/usr/bin/env node
/**
 * PokeMMO Helper — dump importer.
 *
 * Usage:
 *   npm run import-dump -- path/to/dump.zip [--keep]
 *   npm run import-dump -- path/to/dump-folder [--keep] [--out <assets dir>]
 *
 * Reads the official PokeMMO mod-tools dump, keeps only what the app needs,
 * writes compact data to <out>/data and filtered sprites to <out>/sprites (default out: public/),
 * swapping the new folders in atomically,
 * computes a changelog against the previous import, then deletes the source
 * (zip or folder) unless --keep is given.
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { unzipSync } from 'fflate';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2);
const keep = args.includes('--keep');
const outIdx = args.indexOf('--out');
const OUT = path.resolve(outIdx >= 0 ? args[outIdx + 1] : process.env.ASSETS_DIR || path.join(ROOT, 'public'));
const FINAL_DATA = path.join(OUT, 'data');
const FINAL_SPR = path.join(OUT, 'sprites');
// written to a staging folder, then swapped in (the server keeps serving the old data meanwhile)
const STAGE = path.join(OUT, '.import-staging');
const OUT_DATA = path.join(STAGE, 'data');
const OUT_SPR = path.join(STAGE, 'sprites');
const src = args.find((a, i) => !a.startsWith('--') && i !== outIdx + 1);
if (!src) {
  console.error('Usage: npm run import-dump -- <dump.zip | dump folder> [--keep]');
  process.exit(1);
}
const srcPath = path.resolve(src);
if (!fs.existsSync(srcPath)) {
  console.error(`Not found: ${srcPath}`);
  process.exit(1);
}

// ---------------------------------------------------------------- source access
/** Returns { list(): string[] (posix paths), read(p): Buffer } rooted at the dump root. */
function openSource(p) {
  if (fs.statSync(p).isDirectory()) {
    const files = [];
    const walk = (d, rel = '') => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) walk(path.join(d, e.name), r);
        else files.push(r);
      }
    };
    walk(p);
    return { files, read: (r) => fs.readFileSync(path.join(p, ...r.split('/'))) };
  }
  console.log('Unzipping…');
  const entries = unzipSync(new Uint8Array(fs.readFileSync(p)));
  const files = Object.keys(entries).filter((k) => !k.endsWith('/'));
  return { files, read: (r) => Buffer.from(entries[r]) };
}

const source = openSource(srcPath);
const monstersPath = source.files.find((f) => f.endsWith('info/monsters.json'));
if (!monstersPath) {
  console.error('info/monsters.json not found in the dump.');
  process.exit(1);
}
const base = monstersPath.slice(0, -'info/monsters.json'.length); // '' or 'dump/'
const has = new Set(source.files);
const readJson = (rel) => JSON.parse(source.read(base + rel).toString('utf8'));

const monsters = readJson('info/monsters.json');
const skills = readJson('info/skills.json');
const items = readJson('info/items.json');
console.log(`Read ${monsters.length} monsters, ${skills.length} skills, ${items.length} items`);

// ---------------------------------------------------------------- helpers
const title = (s) => s.replace(/'S\b/g, "'s");
const toId = (s) => s.toLowerCase().replace(/♀/g, 'f').replace(/♂/g, 'm').replace(/[^a-z0-9]/g, '');
const cap = (s) => (s ? s[0] + s.slice(1).toLowerCase() : s);
const SEASONS = { Spring: 'SP', Summer: 'SU', Autumn: 'AU', Winter: 'WI', Any: 'ANY' };
const MAX_SPECIES = 999; // ids >= 1000 are event NPC monsters (Elfbots, Pumpkings…)

// Alternate-form entries (id >= 650) → display name + Showdown sprite id
const FORM_INFO = {
  650: ['Deoxys [Attack Forme]', 'deoxys-attack'],
  651: ['Deoxys [Defense Forme]', 'deoxys-defense'],
  652: ['Deoxys [Speed Forme]', 'deoxys-speed'],
  653: ['Wormadam [Sandy Cloak]', 'wormadam-sandy'],
  654: ['Wormadam [Trash Cloak]', 'wormadam-trash'],
  655: ['Shaymin [Sky Forme]', 'shaymin-sky'],
  656: ['Giratina [Origin Forme]', 'giratina-origin'],
  657: ['Rotom [Heat]', 'rotom-heat'],
  658: ['Rotom [Wash]', 'rotom-wash'],
  659: ['Rotom [Frost]', 'rotom-frost'],
  660: ['Rotom [Fan]', 'rotom-fan'],
  661: ['Rotom [Mow]', 'rotom-mow'],
  662: ['Castform [Sunny]', 'castform-sunny'],
  663: ['Castform [Rainy]', 'castform-rainy'],
  664: ['Castform [Snowy]', 'castform-snowy'],
  665: ['Basculin [Blue-Striped]', 'basculin-bluestriped'],
  666: ['Darmanitan [Zen Mode]', 'darmanitan-zen'],
  667: ['Meloetta [Pirouette]', 'meloetta-pirouette'],
};
const SD_SPECIAL = { 29: 'nidoranf', 32: 'nidoranm', 122: 'mrmime', 439: 'mimejr', 250: 'hooh', 474: 'porygonz', 83: 'farfetchd' };

// ---------------------------------------------------------------- moves
const moves = skills
  .map((s) => ({
    id: s.id,
    name: s.name,
    type: cap(s.type),
    cat: s.skill_damage_type, // Physical | Special | Status
    pow: s.base_power,
    acc: s.base_accuracy,
    pp: s.base_pp,
    prio: s.priority,
  }))
  .sort((a, b) => a.id - b.id);

// ---------------------------------------------------------------- pokedex
const species = monsters.filter((m) => m.id <= MAX_SPECIES);
const baseOfForm = {};
for (const m of species) for (const f of m.forms || []) if (f.id !== m.id) baseOfForm[f.id] = m.id;

const uniq = (arr) => [...new Set(arr)];
const pokedex = species.map((m) => {
  const level = [];
  const seen = new Set();
  for (const mv of m.moves) {
    if (mv.type !== 'level') continue;
    const k = `${mv.level}:${mv.id}`;
    if (seen.has(k)) continue;
    seen.add(k);
    level.push([mv.level, mv.id]);
  }
  level.sort((a, b) => a[0] - b[0]);
  const byType = (t) => uniq(m.moves.filter((x) => x.type === t).map((x) => x.id));
  const [n, sdId] = FORM_INFO[m.id] || [m.name, SD_SPECIAL[m.id] || toId(m.name)];
  const ab = m.abilities.map((a) => a.name);
  return {
    id: m.id,
    name: n,
    sd: sdId,
    base: baseOfForm[m.id] || null,
    types: uniq(m.types.map(cap)),
    stats: [m.stats.hp, m.stats.attack, m.stats.defense, m.stats.sp_attack, m.stats.sp_defense, m.stats.speed],
    abilities: [ab[0], ab[1] && ab[1] !== ab[0] ? ab[1] : null, ab[2] && !ab.slice(0, 2).includes(ab[2]) ? ab[2] : null],
    egg: m.egg_groups,
    gender: m.gender_ratio, // 255 genderless, 0 male only, 254 female only, else female chance = g/256
    catch: m.catch_rate,
    exp: m.exp_type_name,
    ev: [m.yields.ev_hp, m.yields.ev_attack, m.yields.ev_defense, m.yields.ev_sp_attack, m.yields.ev_sp_defense, m.yields.ev_speed],
    xp: m.yields.exp,
    hw: [m.height, m.weight],
    obt: m.obtainable,
    evo: m.evolutions.map((e) => ({ id: e.id, type: e.type, val: e.val ?? null })),
    held: uniq(m.held_items.map((h) => h.id)),
    lv: level,
    egm: byType('EGG').concat(byType('EGG & ITEM')),
    tutor: byType('TUTOR'),
    tm: byType('TM??'),
    other: uniq(m.moves.filter((x) => ['SPECIAL', 'EVOLVE', 'PREVO'].includes(x.type)).map((x) => x.id)),
  };
});
// pre-evolution links
const byId = Object.fromEntries(pokedex.map((p) => [p.id, p]));
for (const p of pokedex) for (const e of p.evo) if (byId[e.id] && !byId[e.id].pre) byId[e.id].pre = p.id;

// ---------------------------------------------------------------- items
const BREED_ITEMS = ['Everstone', 'Power Weight', 'Power Bracer', 'Power Belt', 'Power Lens', 'Power Band', 'Power Anklet'];
const heldIds = new Set(pokedex.flatMap((p) => p.held));
const itemById = new Map();
for (const it of items) if (!itemById.has(it.id)) itemById.set(it.id, it);
// The dump has many duplicated item names (one per region). Keep one per name, prefer held-item ids.
const keptItems = new Map();
for (const it of items) {
  const name = it.name?.trim();
  if (!name || name.startsWith('?') || name === '-') continue;
  const prev = keptItems.get(name);
  if (!prev || heldIds.has(it.id)) keptItems.set(name, it);
}
for (const id of heldIds) {
  const it = itemById.get(id);
  if (it) keptItems.set(it.name, it);
}
const itemsOut = [...keptItems.values()]
  .map((it) => ({ id: it.id, name: it.name, desc: (it.desc || '').replace(/\s*\n\s*/g, ' ').trim(), icon: it.icon_id }))
  .sort((a, b) => a.name.localeCompare(b.name));
// held items referencing ids that were deduped away still resolve:
const itemsById = {};
for (const id of heldIds) {
  const it = itemById.get(id);
  if (it) itemsById[id] = { id, name: it.name, desc: (it.desc || '').replace(/\s*\n\s*/g, ' ').trim(), icon: it.icon_id };
}
for (const n of BREED_ITEMS) if (!keptItems.has(n)) console.warn(`  ! breeding item not found in dump: ${n}`);

// ---------------------------------------------------------------- encounters (indexed by location)
const regions = {};
for (const m of species) {
  for (const l of m.locations) {
    const region = l.region_name;
    const reg = (regions[region] ||= { id: l.region_id, name: region, locations: {} });
    const locName = title(l.location_name_full);
    const loc = (reg.locations[locName] ||= { name: locName, area: title(l.location_name), entries: [] });
    loc.entries.push({
      p: m.id,
      f: l.form,
      t: l.type,
      min: l.min_level,
      max: l.max_level,
      s: SEASONS[l.season] || l.season,
      r: [l.rarity_morning, l.rarity_day, l.rarity_night],
      h: l.is_horde_5x ? 5 : l.is_horde_3x ? 3 : 0,
      fl: l.rarity_flags,
    });
  }
}
// dedupe identical entries
for (const reg of Object.values(regions)) {
  for (const loc of Object.values(reg.locations)) {
    const seen = new Set();
    loc.entries = loc.entries.filter((e) => {
      const k = JSON.stringify(e);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
}

// ---------------------------------------------------------------- changelog vs previous import
function loadPrev(rel) {
  try {
    return JSON.parse(fs.readFileSync(path.join(FINAL_DATA, rel), 'utf8'));
  } catch {
    return null;
  }
}
const encKey = (region, loc, e) => `${region}|${loc}|${e.p}|${e.t}|${e.s}|${e.h}`;
const prevKeys = new Set();
let hadPrev = false;
for (const region of Object.keys(regions)) {
  const prev = loadPrev(`encounters/${region.toLowerCase()}.json`);
  if (!prev) continue;
  hadPrev = true;
  for (const loc of prev.locations) for (const e of loc.entries) prevKeys.add(encKey(region, loc.name, e));
}
const nowKeys = new Set();
const added = [];
for (const [region, reg] of Object.entries(regions))
  for (const loc of Object.values(reg.locations))
    for (const e of loc.entries) {
      const k = encKey(region, loc.name, e);
      nowKeys.add(k);
      if (hadPrev && !prevKeys.has(k)) added.push({ region, loc: loc.name, p: e.p, t: e.t, s: e.s });
    }
const removed = hadPrev
  ? [...prevKeys].filter((k) => !nowKeys.has(k)).map((k) => {
      const [region, loc, p, t, s] = k.split('|');
      return { region, loc, p: +p, t, s };
    })
  : [];
const prevMeta = loadPrev('meta.json');
const prevDex = loadPrev('pokedex.json');
const prevIds = new Set((prevDex || []).map((p) => p.id));
const newSpecies = prevDex ? pokedex.filter((p) => !prevIds.has(p.id)).map((p) => p.id) : [];

// balance changes: species fields, learnsets and move stats
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const speciesChanges = [];
if (prevDex) {
  const prevById = new Map(prevDex.map((p) => [p.id, p]));
  for (const p of pokedex) {
    const o = prevById.get(p.id);
    if (!o) continue;
    const fields = {};
    for (const k of ['types', 'stats', 'abilities', 'egg', 'gender', 'catch', 'ev', 'held']) if (!same(o[k], p[k])) fields[k] = [o[k], p[k]];
    const set = (lv) => new Set(lv.map(([l, id]) => `${l}:${id}`));
    const [ol, nl] = [set(o.lv), set(p.lv)];
    const lvAdd = [...nl].filter((x) => !ol.has(x));
    const lvRem = [...ol].filter((x) => !nl.has(x));
    const listDiff = (a, b) => [b.filter((x) => !a.includes(x)), a.filter((x) => !b.includes(x))];
    const [eggAdd, eggRem] = listDiff(o.egm, p.egm);
    const [tmAdd, tmRem] = listDiff([...o.tm, ...o.tutor], [...p.tm, ...p.tutor]);
    if (Object.keys(fields).length || lvAdd.length || lvRem.length || eggAdd.length || eggRem.length || tmAdd.length || tmRem.length)
      speciesChanges.push({ id: p.id, fields, lvAdd, lvRem, eggAdd, eggRem, tmAdd, tmRem });
  }
}
const prevMoves = loadPrev('moves.json');
const moveChanges = [];
if (prevMoves) {
  const pm = new Map(prevMoves.map((m) => [m.id, m]));
  for (const m of moves) {
    const o = pm.get(m.id);
    if (!o) {
      moveChanges.push({ id: m.id, added: true });
      continue;
    }
    const fields = {};
    for (const k of ['name', 'type', 'cat', 'pow', 'acc', 'pp', 'prio']) if (o[k] !== m[k]) fields[k] = [o[k], m[k]];
    if (Object.keys(fields).length) moveChanges.push({ id: m.id, fields });
  }
}

const prevChangelog = (() => {
  const c = loadPrev('changelog.json');
  return Array.isArray(c) ? c : [];
})();

// ---------------------------------------------------------------- write data
fs.rmSync(STAGE, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT_DATA, 'encounters'), { recursive: true });
const write = (rel, obj) => fs.writeFileSync(path.join(OUT_DATA, rel), JSON.stringify(obj));

write('pokedex.json', pokedex);
write('moves.json', moves);
write('items.json', { list: itemsOut, byId: itemsById });
const regionIndex = [];
for (const reg of Object.values(regions).sort((a, b) => a.id - b.id)) {
  const locs = Object.values(reg.locations).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  write(`encounters/${reg.name.toLowerCase()}.json`, { region: reg.name, locations: locs });
  regionIndex.push({ id: reg.id, name: reg.name, file: `${reg.name.toLowerCase()}.json`, locations: locs.map((l) => l.name) });
}
const hash = crypto.createHash('sha1').update(source.read(monstersPath)).digest('hex').slice(0, 10);
const meta = {
  importedAt: new Date().toISOString(),
  hash,
  counts: { species: pokedex.length, moves: moves.length, items: itemsOut.length, encounters: nowKeys.size },
  regions: regionIndex,
};
write('meta.json', meta);
if (hadPrev && prevMeta?.hash !== hash) {
  prevChangelog.unshift({ date: meta.importedAt, hash, prevHash: prevMeta?.hash, added, removed, newSpecies, speciesChanges, moveChanges });
}
write('changelog.json', prevChangelog.slice(0, 20));

// ---------------------------------------------------------------- sprites
const dirs = { front: 'front', shiny: 'front-shiny', icon: 'icons', iconShiny: 'icons-shiny', item: 'items' };
for (const d of Object.values(dirs)) fs.mkdirSync(path.join(OUT_SPR, d), { recursive: true });
let nSpr = 0;
const copy = (rel, outDir, name) => {
  const full = base + rel;
  if (!has.has(full)) return false;
  fs.writeFileSync(path.join(OUT_SPR, outDir, name), source.read(full));
  nSpr++;
  return true;
};
for (const p of pokedex) {
  // gender-dimorphic species are stored as -m / -f: keep the male one
  copy(`sprites/battlesprites/${p.id}-front-n.png`, dirs.front, `${p.id}.png`) ||
    copy(`sprites/battlesprites/${p.id}-front-n-m.png`, dirs.front, `${p.id}.png`);
  copy(`sprites/battlesprites/${p.id}-front-s.png`, dirs.shiny, `${p.id}.png`) ||
    copy(`sprites/battlesprites/${p.id}-front-s-m.png`, dirs.shiny, `${p.id}.png`);
  copy(`sprites/monstericons/${p.id}-0.png`, dirs.icon, `${p.id}.png`);
  copy(`sprites/monstericons/${p.id}-0-s.png`, dirs.iconShiny, `${p.id}.png`);
}
const iconIds = new Set([...itemsOut.map((i) => i.icon), ...Object.values(itemsById).map((i) => i.icon)]);
for (const ic of iconIds) copy(`sprites/itemicons/${ic}.png`, dirs.item, `${ic}.png`);

// ---------------------------------------------------------------- report & cleanup
const dirSize = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? dirSize(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
console.log(`Data:    ${mb(dirSize(OUT_DATA))} → ${FINAL_DATA}`);
console.log(`Sprites: ${nSpr} files, ${mb(dirSize(OUT_SPR))} → ${FINAL_SPR}`);

// swap staging → live
for (const [stage, final] of [[OUT_SPR, FINAL_SPR], [OUT_DATA, FINAL_DATA]]) {
  const old = final + '.old';
  fs.rmSync(old, { recursive: true, force: true });
  if (fs.existsSync(final)) fs.renameSync(final, old);
  fs.renameSync(stage, final);
  fs.rmSync(old, { recursive: true, force: true });
}
fs.rmSync(STAGE, { recursive: true, force: true });
console.log(`Regions: ${regionIndex.map((r) => `${r.name} (${r.locations.length})`).join(', ')}`);
if (hadPrev) console.log(`Changes: +${added.length} / -${removed.length} encounters, ${newSpecies.length} new species, ${speciesChanges.length} species & ${moveChanges.length} moves changed`);

if (!keep) {
  fs.rmSync(srcPath, { recursive: true, force: true });
  console.log(`Removed source ${path.relative(ROOT, srcPath) || srcPath} (use --keep to preserve it)`);
}
console.log('Done.');

// How a species can learn a move: its own learnset first, then its pre-evolutions
// (and the base species for alternate forms).
// Returns [{ kind: 'level'|'egg'|'tutor'|'tm'|'other', level?, via? }] — empty = cannot learn.
function own(p, moveId, via) {
  const out = [];
  const lv = p.lv.filter(([, id]) => id === moveId).map(([l]) => l);
  if (lv.length) out.push({ kind: 'level', level: Math.min(...lv), via });
  if (p.egm.includes(moveId)) out.push({ kind: 'egg', via });
  if (p.tutor.includes(moveId)) out.push({ kind: 'tutor', via });
  if (p.tm.includes(moveId)) out.push({ kind: 'tm', via });
  if (p.other.includes(moveId)) out.push({ kind: 'other', via });
  return out;
}

export function learnMethods(p, moveId, core) {
  const out = own(p, moveId, null);
  const kinds = new Set(out.map((m) => m.kind));
  let cur = p.base ? core.dexById.get(p.base) : p.pre ? core.dexById.get(p.pre) : null;
  let guard = 0;
  while (cur && guard++ < 5) {
    for (const m of own(cur, moveId, cur.name)) {
      if (!kinds.has(m.kind)) {
        kinds.add(m.kind);
        out.push(m);
      }
    }
    cur = cur.pre ? core.dexById.get(cur.pre) : null;
  }
  return out;
}

export const onlyByEgg = (methods) => methods.length > 0 && methods.every((m) => m.kind === 'egg');

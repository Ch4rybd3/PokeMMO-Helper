// Egg move chains: how to get an egg move onto a target species through successive breedings.
// A father passes the move if he knows it. A father "knows it" either directly (level-up, TM,
// tutor — terminal) or because he was himself bred with it (chain, needs both genders).
import { learnMethods } from './learn.js';

const NO_BREED = new Set(['cannot breed', 'genderless', 'ditto']);
const groups = (p) => p.egg.filter((g) => !NO_BREED.has(g));
export const compatible = (a, b) => groups(a).some((g) => groups(b).includes(g));
const maleOk = (p) => p.gender !== 254 && p.gender !== 255;
const bothGenders = (p) => p.gender > 0 && p.gender < 254;

/**
 * @returns Map speciesId -> { dist, how } where dist = breedings needed before this species
 * can be a father knowing the move (0 = learns it itself), how = terminal learn methods.
 */
export function chainDistances(moveId, core, maxDepth = 4) {
  const species = core.dex.filter((p) => !p.base && groups(p).length);
  const dist = new Map();
  for (const p of species) {
    if (!maleOk(p)) continue;
    const how = learnMethods(p, moveId, core).filter((m) => m.kind !== 'egg');
    if (how.length) dist.set(p.id, { dist: 0, how });
  }
  // egg learners that can be bred as intermediates (child = base of its family)
  const eggLearners = species.filter((p) => !p.pre && p.egm.includes(moveId) && bothGenders(p));
  for (let d = 1; d <= maxDepth; d++) {
    const level = [...dist.entries()].filter(([, v]) => v.dist === d - 1).map(([id]) => core.dexById.get(id));
    let added = false;
    for (const s of eggLearners) {
      if (dist.has(s.id)) continue;
      if (level.some((f) => f.id !== s.id && compatible(f, s))) {
        dist.set(s.id, { dist: d, how: [] });
        added = true;
      }
    }
    if (!added) break;
  }
  return dist;
}

/** Fathers able to pass the move to `target` (sorted by chain length). */
export function fathersFor(target, dist, core) {
  const out = [];
  for (const [id, v] of dist) {
    const f = core.dexById.get(id);
    if (f.id === target.id || !compatible(f, target)) continue;
    out.push({ f, ...v });
  }
  return out.sort((a, b) => a.dist - b.dist || a.f.name.localeCompare(b.f.name));
}

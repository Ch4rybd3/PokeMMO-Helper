// PokeMMO breeding planner.
//
// Rules modelled (PokeMMO):
//  - Both parents are consumed by each breeding.
//  - A parent holding a Brace (Power item) guarantees the child gets that parent's IV for the stat.
//  - A parent holding an Everstone guarantees its nature.
//  - Each parent holds one item, so each breeding locks exactly 2 "attributes" (stat IV or nature).
//  - Attributes shared by both parents (e.g. both 31 HP) are inherited without an item.
//
// So a target with k attributes (n perfect IVs, + nature) is a binary pyramid of 2^(k-1) single-
// attribute parents and 2^(k-1) − 1 breedings.

export const NATURE = 'NAT';

/**
 * Builds a balanced breeding pyramid.
 * At each breeding of set S, two attributes x / y are locked: parent A = S∖{y} holds x's item,
 * parent B = S∖{x} holds y's item; every other attribute is shared by both parents.
 * Greedy balancing: lock the attributes already the most represented among the parents,
 * which gives the classic 1/3/4/4/4 split for a 5×31. The nature is always one of the
 * locked attributes so only one natured parent is needed.
 * @param {string[]} attrs e.g. ['HP','Atk','Spe'] (+ 'NAT' if natured)
 */
export function buildTree(attrs) {
  const count = Object.fromEntries(attrs.map((a) => [a, 0]));
  const build = (S) => {
    if (S.length === 1) {
      count[S[0]]++;
      return { attrs: S };
    }
    const cands = [...S].sort((a, b) => count[b] - count[a] || S.indexOf(a) - S.indexOf(b));
    let x, y;
    if (S.includes(NATURE)) {
      y = NATURE;
      x = cands.find((a) => a !== NATURE);
    } else [x, y] = cands;
    const A = build(S.filter((a) => a !== y));
    A.item = x;
    const B = build(S.filter((a) => a !== x));
    B.item = y;
    return { attrs: S, children: [A, B] };
  };
  return build(attrs);
}

/** Flatten into rows by depth (root = 0). */
export function levels(tree) {
  const rows = [];
  const walk = (n, d) => {
    (rows[d] ||= []).push(n);
    n.children?.forEach((c) => walk(c, d + 1));
  };
  walk(tree, 0);
  return rows;
}

export function plan({ stats, natured, finalGender = false, genderless = false, costs }) {
  const attrs = [...stats];
  if (natured) attrs.push(NATURE);
  if (!attrs.length) return null;
  const tree = buildTree(attrs);
  let breeds = 0;
  let braces = 0;
  let everstones = 0;
  const leaves = {};
  const walk = (n) => {
    if (n.item === NATURE) everstones++;
    else if (n.item) braces++;
    if (n.children) {
      breeds++;
      n.children.forEach(walk);
    } else {
      leaves[n.attrs[0]] = (leaves[n.attrs[0]] || 0) + 1;
    }
  };
  walk(tree);
  // every intermediate child needs a chosen gender to be bred again; the final one is optional
  const genders = genderless ? 0 : Math.max(0, breeds - 1) + (finalGender && breeds > 0 ? 1 : 0);
  const parents = Object.values(leaves).reduce((s, v) => s + v, 0);
  const naturedParents = leaves[NATURE] || 0;
  const ivParents = parents - naturedParents;
  const cost = braces * costs.brace + everstones * costs.everstone + genders * costs.gender;
  const parentCost = ivParents * (costs.base || 0) + naturedParents * (costs.natured || 0);
  return { tree, rows: levels(tree), breeds, braces, everstones, genders, leaves, parents, cost, parentCost, total: cost + parentCost };
}

// Which Power item locks which stat
export const BRACES = { HP: 'Power Weight', Atk: 'Power Bracer', Def: 'Power Belt', SpA: 'Power Lens', SpD: 'Power Band', Spe: 'Power Anklet' };

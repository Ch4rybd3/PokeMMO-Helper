<script>
  // Defensive matchup table + offensive coverage of a team (list of guide/team mons).
  import { TYPES, TYPE_COLORS, effectiveness, iconUrl } from '../../lib/pokemon.js';
  import { t } from '../../lib/i18n.svelte.js';
  import TypeBadge from '../TypeBadge.svelte';

  let { mons, core } = $props();

  let team = $derived(
    mons
      .map((m) => ({ m, p: core.species(m.species) }))
      .filter((x) => x.p),
  );

  // Abilities that grant immunities / resistances.
  const ABILITY_MOD = { Levitate: { Ground: 0 }, 'Flash Fire': { Fire: 0 }, 'Water Absorb': { Water: 0 }, 'Volt Absorb': { Electric: 0 }, 'Motor Drive': { Electric: 0 }, 'Lightning Rod': { Electric: 0 }, 'Storm Drain': { Water: 0 }, 'Sap Sipper': { Grass: 0 }, 'Dry Skin': { Water: 0, Fire: 1.25 }, 'Thick Fat': { Fire: 0.5, Ice: 0.5 }, Heatproof: { Fire: 0.5 } };
  const mult = (ty, x) => {
    let v = effectiveness(ty, x.p.types);
    const mod = ABILITY_MOD[x.m.ability]?.[ty];
    if (mod !== undefined) v = mod === 0 ? 0 : v * mod;
    if (x.m.ability === 'Wonder Guard' && v <= 1) v = 0;
    return v;
  };

  let defense = $derived(
    TYPES.map((ty) => {
      const vals = team.map((x) => mult(ty, x));
      const weak = vals.filter((v) => v > 1).length;
      const resist = vals.filter((v) => v < 1).length;
      return { ty, vals, weak, resist, danger: weak >= 3 || (weak >= 2 && resist === 0) };
    }),
  );

  // Offensive: best multiplier the team's damaging moves reach against each mono-type.
  let moveTypes = $derived.by(() => {
    const map = new Map();
    for (const x of team)
      for (const alts of x.m.moves)
        for (const name of alts) {
          const mv = core.move(name);
          if (mv && mv.cat !== 'Status' && mv.pow) {
            if (!map.has(mv.type)) map.set(mv.type, new Set());
            map.get(mv.type).add(mv.name);
          }
        }
    return map;
  });
  let offense = $derived(
    TYPES.map((def) => {
      let best = 0;
      const by = [];
      for (const [atk, names] of moveTypes) {
        const v = effectiveness(atk, [def]);
        if (v > best) best = v;
        if (v > 1) by.push(...names);
      }
      return { def, best, by };
    }),
  );
  let uncovered = $derived(offense.filter((o) => o.best <= 1 && moveTypes.size));

  const cls = (v) => (v === 0 ? 'immune' : v >= 4 ? 'x4' : v > 1 ? 'x2' : v <= 0.25 ? 'r4' : v < 1 ? 'r2' : '');
  const fmt = (v) => (v === 0 ? '0' : v === 1 ? '' : v === 0.5 ? '½' : v === 0.25 ? '¼' : `${v}`);
</script>

<div class="cov">
  <div class="tablewrap">
    <table>
      <thead>
        <tr>
          <th></th>
          {#each team as x}<th><img src={iconUrl(x.p, x.m.shiny)} alt={x.p.name} title={x.m.nickname || x.p.name} /></th>{/each}
          <th class="sum">↓</th>
          <th class="sum">↑</th>
        </tr>
      </thead>
      <tbody>
        {#each defense as d}
          <tr class:danger={d.danger}>
            <td><TypeBadge type={d.ty} small /></td>
            {#each d.vals as v}<td class="c {cls(v)}">{fmt(v)}</td>{/each}
            <td class="sum bad">{d.weak || ''}</td>
            <td class="sum good">{d.resist || ''}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  {#if moveTypes.size}
    <div class="off">
      <h4>{t('team.offense')}</h4>
      <div class="offgrid">
        {#each offense as o}
          <span class="o" class:none={o.best <= 1} title={o.by.join(', ')} style:--c={TYPE_COLORS[o.def]}>
            {o.def} <b>{o.best > 1 ? '×' + o.best : o.best === 1 ? '×1' : o.best === 0 ? '×0' : '×½'}</b>
          </span>
        {/each}
      </div>
      {#if uncovered.length}
        <p class="muted small">{t('team.uncovered')}: {uncovered.map((o) => o.def).join(', ')}</p>
      {/if}
    </div>
  {/if}
</div>

<style>
  .cov {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 1rem;
    align-items: start;
  }
  .tablewrap {
    overflow-x: auto;
  }
  table {
    border-collapse: collapse;
    font-size: 0.8rem;
  }
  th,
  td {
    padding: 0.15rem 0.3rem;
    text-align: center;
  }
  th img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  td:first-child {
    text-align: left;
  }
  .c {
    min-width: 30px;
    font-weight: 700;
    border-radius: 4px;
  }
  .x2 {
    background: rgb(255 92 92 / 0.25);
    color: var(--bad);
  }
  .x4 {
    background: rgb(255 92 92 / 0.55);
    color: #fff;
  }
  .r2 {
    background: rgb(74 222 128 / 0.18);
    color: var(--good);
  }
  .r4 {
    background: rgb(74 222 128 / 0.35);
    color: var(--good);
  }
  .immune {
    background: rgb(120 120 140 / 0.35);
  }
  .sum {
    font-weight: 700;
    min-width: 24px;
  }
  .bad {
    color: var(--bad);
  }
  .good {
    color: var(--good);
  }
  tr.danger td:first-child {
    box-shadow: inset 3px 0 0 var(--bad);
  }
  h4 {
    margin: 0 0 0.4rem;
  }
  .offgrid {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
  }
  .o {
    font-size: 0.78rem;
    padding: 0.1rem 0.45rem;
    border-radius: 5px;
    border-left: 3px solid var(--c);
    background: var(--panel-2);
  }
  .o b {
    color: var(--good);
  }
  .o.none b {
    color: var(--bad);
  }
  .small {
    font-size: 0.8rem;
  }
  @media (max-width: 800px) {
    .cov {
      grid-template-columns: 1fr;
    }
  }
</style>

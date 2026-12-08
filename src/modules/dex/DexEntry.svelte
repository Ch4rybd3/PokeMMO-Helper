<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href } from '../../lib/router.svelte.js';
  import { STATS, TYPES, TYPE_COLORS, weaknesses, iconUrl, genderLabel, calcStats } from '../../lib/pokemon.js';
  import { total, eggLabel, evoLabel, familyRoot, genOf } from '../../lib/dexutil.js';
  import { loadRegion } from '../../lib/data.js';
  import { seasonList } from '../../lib/clock.svelte.js';
  import Sprite from '../../components/Sprite.svelte';
  import TypeBadge from '../../components/TypeBadge.svelte';
  import ItemIcon from '../../components/ItemIcon.svelte';

  let { core, id } = $props();
  let p = $derived(core.dexById.get(id));
  let tab = $state('level');

  const STAT_COLORS = ['#ff5959', '#f5ac78', '#fae078', '#9db7f5', '#a7db8d', '#fa92b2'];
  let weak = $derived(p ? weaknesses(p.types) : {});
  let prev = $derived(core.dex.filter((d) => !d.base && d.id < (p?.base || id)).at(-1));
  let next = $derived(core.dex.find((d) => !d.base && d.id > (p?.base || id)));
  let forms = $derived(p ? core.dex.filter((d) => d.id !== p.id && (d.base === (p.base || p.id) || d.id === p.base)) : []);

  // Evolution family tree
  let root = $derived(p ? familyRoot(p, core) : null);
  function children(n) {
    return n.evo.map((e) => ({ e, p: core.dexById.get(e.id) })).filter((x) => x.p);
  }

  // Learnset
  const fullMove = (mid) => core.movesById.get(mid);
  let learn = $derived.by(() => {
    if (!p) return {};
    const list = (ids) => ids.map(fullMove).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
    return {
      level: p.lv.map(([l, mid]) => ({ l, m: fullMove(mid) })).filter((x) => x.m),
      egg: list(p.egm),
      tutor: list(p.tutor),
      tm: list(p.tm),
      other: list(p.other),
    };
  });
  const TABS = [
    ['level', 'dex.byLevel'],
    ['egg', 'dex.egg'],
    ['tutor', 'dex.tutor'],
    ['tm', 'dex.tm'],
    ['other', 'dex.other'],
  ];

  // Locations (lazy: loads every region once)
  let locs = $state(null);
  $effect(() => {
    if (!p) return;
    const pid = p.id;
    Promise.all(core.meta.regions.map((r) => loadRegion(r.file))).then((regions) => {
      const map = new Map();
      for (const reg of regions)
        for (const loc of reg.locations)
          for (const e of loc.entries) {
            if (e.p !== pid) continue;
            const k = `${reg.region}|${loc.name}|${e.t}|${e.h}`;
            const m = map.get(k) || { region: reg.region, loc: loc.name, t: e.t, h: e.h, min: e.min, max: e.max, seasons: new Set() };
            m.min = Math.min(m.min, e.min);
            m.max = Math.max(m.max, e.max);
            m.seasons.add(e.s);
            map.set(k, m);
          }
      locs = [...map.values()];
    });
  });
  let lv100 = $derived(p ? [calcStats(p.stats, { level: 100, ivs: [0, 0, 0, 0, 0, 0], evs: [0, 0, 0, 0, 0, 0], nature: 'Hardy' }), calcStats(p.stats, { level: 100, evs: [252, 252, 252, 252, 252, 252], nature: 'Hardy' })] : null);
</script>

{#snippet evoNode(n)}
  <div class="evo">
    <a href={href('/dex', { id: n.id })} class="evomon" class:cur={n.id === p.id}>
      <img src={iconUrl(n)} alt="" />
      <span>{n.name}</span>
    </a>
    {#if children(n).length}
      <div class="evokids">
        {#each children(n) as c}
          <div class="evostep">
            <span class="arrow">→ <small>{evoLabel(c.e, core)}</small></span>
            {@render evoNode(c.p)}
          </div>
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

{#if !p}
  <p class="error">Pokémon #{id} not found. <a href={href('/dex')}>← {t('dex.name')}</a></p>
{:else}
  <div class="nav">
    <a href={href('/dex')}>← {t('dex.name')}</a>
    <span>
      {#if prev}<a href={href('/dex', { id: prev.id })}>‹ #{prev.id} {prev.name}</a>{/if}
      {#if next}<a href={href('/dex', { id: next.id })}>#{next.id} {next.name} ›</a>{/if}
    </span>
  </div>

  <div class="top">
    <div class="panel hero">
      <div class="sprites">
        <Sprite {p} shiny={false} size={110} />
        <Sprite {p} shiny={true} size={110} />
      </div>
      <h1>{p.name} <small class="muted">#{p.id}</small></h1>
      <div class="types">{#each p.types as ty}<TypeBadge type={ty} />{/each}</div>
      <div class="muted small">Gen {genOf(p.base || p.id)}{p.obt ? '' : ' · ' + t('dex.notObtainable')}</div>
      {#if forms.length}
        <div class="forms">
          {#each forms as f}<a href={href('/dex', { id: f.id })} class="chip">{f.name}</a>{/each}
        </div>
      {/if}
      <div class="links">
        <a href={href('/nmls', { mode: 'mon', mon: p.base || p.id })}>✨ {t('nmls.where')}</a>
        <a href={href('/breed', { mon: p.base || p.id })}>🥚 {t('breed.name')}</a>
        <a href={href('/eggchain', { mon: p.base || p.id })}>🧬 {t('egg.name')}</a>
      </div>
    </div>

    <div class="panel">
      <h3>{t('dex.stats')}</h3>
      <div class="stats">
        {#each p.stats as v, i}
          <span class="sl">{STATS[i]}</span>
          <span class="sv">{v}</span>
          <span class="bar"><span style:width="{Math.min(v / 200, 1) * 100}%" style:background={STAT_COLORS[i]}></span></span>
          <span class="muted range">{lv100[0][i]}–{lv100[1][i]}</span>
        {/each}
        <span class="sl"><b>{t('dex.total')}</b></span><span class="sv"><b>{total(p)}</b></span><span></span><span class="muted range">Lv.100</span>
      </div>
    </div>

    <div class="panel info">
      <h3>{t('dex.info')}</h3>
      <dl>
        <dt>{t('nmls.abilities')}</dt>
        <dd>{#each p.abilities as a, i}{#if a}<span class="chip">{a}{i === 2 ? ' (H)' : ''}</span>{/if}{/each}</dd>
        <dt>{t('dex.gender')}</dt>
        <dd>{genderLabel(p.gender)}</dd>
        <dt>{t('breed.eggGroups')}</dt>
        <dd>{p.egg.map(eggLabel).join(', ')}</dd>
        <dt>{t('nmls.catch')}</dt>
        <dd>{p.catch}</dd>
        <dt>{t('dex.growth')}</dt>
        <dd>{p.exp} · {p.xp} XP</dd>
        <dt>{t('dex.evYield')}</dt>
        <dd>{p.ev.map((v, i) => (v ? `${v} ${STATS[i]}` : null)).filter(Boolean).join(', ')}</dd>
        <dt>{t('dex.size')}</dt>
        <dd>{p.hw[0] / 10} m · {p.hw[1] / 10} kg</dd>
        {#if p.held.length}
          <dt>{t('nmls.held')}</dt>
          <dd class="held">{#each p.held as hid}<ItemIcon item={core.itemById(hid)} />{/each}</dd>
        {/if}
      </dl>
    </div>
  </div>

  <div class="panel">
    <h3>{t('dex.defenses')}</h3>
    <div class="weak">
      {#each TYPES as ty}
        {@const v = weak[ty]}
        <span class="w" class:x2={v > 1} class:r={v < 1 && v > 0} class:im={v === 0}>
          <TypeBadge type={ty} small />
          <b>{v === 0.5 ? '½' : v === 0.25 ? '¼' : '×' + v}</b>
        </span>
      {/each}
    </div>
  </div>

  {#if root && (root.evo.length || root.id !== p.id)}
    <div class="panel">
      <h3>{t('dex.evolution')}</h3>
      {@render evoNode(root)}
    </div>
  {/if}

  <div class="panel">
    <div class="tabs">
      {#each TABS as [k, label]}
        <button class:on={tab === k} onclick={() => (tab = k)} disabled={!learn[k]?.length}>{t(label)} <small>{learn[k]?.length || 0}</small></button>
      {/each}
      <a class="mf" href={href('/movefinder', { m: '' })}>🔎 {t('mf.name')}</a>
    </div>
    <table class="moves">
      <thead>
        <tr>
          {#if tab === 'level'}<th>Lv.</th>{/if}
          <th>{t('dex.move')}</th>
          <th>Type</th>
          <th>Cat.</th>
          <th class="num">BP</th>
          <th class="num">Acc</th>
          <th class="num">PP</th>
        </tr>
      </thead>
      <tbody>
        {#each tab === 'level' ? learn.level : learn[tab].map((m) => ({ m })) as row}
          <tr>
            {#if tab === 'level'}<td class="muted">{row.l}</td>{/if}
            <td><a href={href('/movefinder', { m: row.m.id })} class="mvlink" style:--c={TYPE_COLORS[row.m.type]}>{row.m.name}</a></td>
            <td><TypeBadge type={row.m.type} small /></td>
            <td class="muted">{row.m.cat}</td>
            <td class="num">{row.m.pow || '—'}</td>
            <td class="num">{row.m.acc || '—'}</td>
            <td class="num">{row.m.pp}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="panel">
    <h3>{t('nmls.where')}</h3>
    {#if !locs}
      <p class="muted">{t('common.loading')}</p>
    {:else if !locs.length}
      <p class="muted">{t('dex.noWild')}</p>
    {:else}
      <div class="locs">
        {#each locs as l}
          <a class="chip" href={href('/nmls', { region: l.region, loc: l.loc, season: 'all', time: 'all' })} title="{l.t} · Lv. {l.min}–{l.max} · {seasonList(l.seasons).map((s) => t('season.' + s)).join(', ')}">
            <b>{l.region}</b> {l.loc} <span class="muted">· {l.t}{l.h ? ' ×' + l.h : ''}</span>
          </a>
        {/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .nav {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin: 0.25rem 0 0.75rem;
  }
  .nav span {
    display: flex;
    gap: 1rem;
  }
  .nav a {
    text-decoration: none;
  }
  .top {
    display: grid;
    grid-template-columns: 1fr 1.2fr 1.2fr;
    gap: 1rem;
    margin-bottom: 1rem;
  }
  .panel + .panel,
  .top + .panel {
    margin-top: 1rem;
  }
  .top .panel {
    margin-top: 0;
  }
  .hero {
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.4rem;
  }
  .sprites {
    display: flex;
    gap: 0.5rem;
  }
  h1 {
    margin: 0;
    font-size: 1.6rem;
  }
  h3 {
    margin: 0 0 0.75rem;
  }
  .types,
  .forms,
  .links {
    display: flex;
    gap: 0.3rem;
    flex-wrap: wrap;
    justify-content: center;
  }
  .links {
    gap: 0.8rem;
    font-size: 0.88rem;
  }
  .forms a {
    text-decoration: none;
    color: var(--text);
  }
  .small {
    font-size: 0.82rem;
  }
  .stats {
    display: grid;
    grid-template-columns: auto auto 1fr auto;
    gap: 0.35rem 0.6rem;
    align-items: center;
  }
  .sl {
    color: var(--muted);
    font-size: 0.85rem;
  }
  .sv {
    text-align: right;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .bar {
    height: 8px;
    background: var(--panel-2);
    border-radius: 4px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    border-radius: 4px;
  }
  .range {
    font-size: 0.75rem;
    font-variant-numeric: tabular-nums;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.35rem 0.8rem;
    margin: 0;
    font-size: 0.9rem;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .weak {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .w {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: 0.1rem;
    font-size: 0.8rem;
    min-width: 62px;
    opacity: 0.55;
  }
  .w.x2 {
    opacity: 1;
    color: var(--bad);
  }
  .w.r {
    opacity: 1;
    color: var(--good);
  }
  .w.im {
    opacity: 1;
    color: var(--muted);
  }
  .evo {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .evokids {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .evostep {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .arrow {
    color: var(--muted);
    white-space: nowrap;
  }
  .arrow small {
    font-size: 0.75rem;
  }
  .evomon {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-decoration: none;
    color: var(--text);
    font-size: 0.85rem;
    padding: 0.3rem;
    border-radius: 8px;
    border: 1px solid transparent;
  }
  .evomon.cur {
    border-color: var(--accent);
  }
  .evomon img {
    width: 40px;
    height: 40px;
    image-rendering: pixelated;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    margin-bottom: 0.6rem;
  }
  .tabs button.on {
    border-color: var(--accent);
    background: var(--accent-soft);
    color: var(--accent);
  }
  .mf {
    margin-left: auto;
    align-self: center;
    text-decoration: none;
  }
  .moves {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }
  .moves th,
  .moves td {
    padding: 0.25rem 0.5rem;
    border-bottom: 1px solid var(--border);
    text-align: left;
  }
  .moves th {
    color: var(--muted);
    font-weight: 500;
  }
  .num {
    text-align: right !important;
  }
  .mvlink {
    color: var(--text);
    text-decoration: none;
    border-left: 3px solid var(--c);
    padding-left: 0.35rem;
  }
  .mvlink:hover {
    color: var(--accent);
  }
  .locs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .locs a {
    text-decoration: none;
    color: var(--text);
  }
  .locs a:hover {
    border-color: var(--accent);
  }
  @media (max-width: 1000px) {
    .top {
      grid-template-columns: 1fr;
    }
  }
</style>

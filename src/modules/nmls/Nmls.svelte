<script>
  import { loadCore, loadRegion } from '../../lib/data.js';
  import { route, setQuery, href } from '../../lib/router.svelte.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { current, SEASONS, seasonList } from '../../lib/clock.svelte.js';
  import { settings } from '../../lib/settings.svelte.js';
  import { iconUrl } from '../../lib/pokemon.js';
  import { moveRisk, abilityRisk, itemRisk } from '../../lib/risks.js';
  import { wildMovesetRange } from '../../lib/pokemon.js';
  import Autocomplete from '../../components/Autocomplete.svelte';
  import EncounterCard from './EncounterCard.svelte';

  const REGION_ORDER = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unova'];
  const METHOD_ORDER = ['Grass', 'Dark Grass', 'Cave', 'Inside', 'Water', 'Fishing', 'Old Rod', 'Good Rod', 'Super Rod', 'Rocks', 'Headbutt', 'Sweet Scent', 'Shadow', 'Dust Cloud', 'Honey Tree'];
  const methodRank = (m) => {
    const i = METHOD_ORDER.indexOf(m);
    return i < 0 ? 99 : i;
  };

  let core = $state(null);
  loadCore().then((c) => (core = c));

  // ---- URL-backed state
  let q = $derived(route.query);
  let mode = $derived(q.mode === 'mon' ? 'mon' : 'loc');
  let regionName = $derived(q.region || 'Kanto');
  let locName = $derived(q.loc || '');
  let seasonSel = $derived(q.season || 'now'); // now | SP | SU | AU | WI | all
  let timeSel = $derived(q.time ?? 'now'); // now | 0 | 1 | 2 | all
  let methodSel = $derived(q.method || '');
  let riskOnly = $derived(q.risk === '1');
  let shiny = $state(settings.shiny);

  let clockNow = $derived(current());
  let season = $derived(seasonSel === 'now' ? clockNow.season : seasonSel);
  let timeIdx = $derived(timeSel === 'now' ? clockNow.timeIndex : timeSel === 'all' ? -1 : +timeSel);

  let regions = $derived(core ? REGION_ORDER.map((n) => core.meta.regions.find((r) => r.name === n)).filter(Boolean) : []);
  let region = $derived(regions.find((r) => r.name === regionName));
  let regionData = $state(null);
  $effect(() => {
    if (!region) return;
    const file = region.file;
    regionData = null;
    loadRegion(file).then((d) => {
      if (region?.file === file) regionData = d;
    });
  });
  let location = $derived(regionData?.locations.find((l) => l.name === locName));

  function merge(entries, onlyP = null) {
    const map = new Map();
    for (const e of entries) {
      if (onlyP !== null && e.p !== onlyP) continue;
      if (season !== 'all' && e.s !== season && e.s !== 'ANY') continue;
      const key = `${e.p}|${e.t}|${e.h}`;
      const m = map.get(key);
      if (!m) {
        map.set(key, { p: e.p, t: e.t, h: e.h, min: e.min, max: e.max, seasons: new Set([e.s]), r: [...e.r], fl: e.fl, showSeasons: season === 'all' });
      } else {
        m.min = Math.min(m.min, e.min);
        m.max = Math.max(m.max, e.max);
        m.seasons.add(e.s);
        m.r = m.r.map((v, i) => {
          const w = e.r[i];
          if (v === w || w === '--') return v;
          if (v === '--') return w;
          return [...new Set([...v.split('/'), w])].join('/');
        });
      }
    }
    let list = [...map.values()];
    if (timeIdx >= 0) list = list.filter((e) => e.r[timeIdx] !== '--');
    return list;
  }
  const rv = (r) => {
    const v = parseFloat(r);
    return isNaN(v) ? -1 : v;
  };
  function hasRisk(e) {
    const p = core.dexById.get(e.p);
    if (p.abilities.some((a) => a && abilityRisk(a))) return true;
    if (p.held.some((id) => itemRisk(core.itemById(id)?.name))) return true;
    return wildMovesetRange(p.lv, e.min, e.max).some((m) => moveRisk(core.movesById.get(m.id)?.name));
  }

  let merged = $derived(location && core ? merge(location.entries) : []);
  let methods = $derived([...new Set(merged.map((e) => e.t))].sort((a, b) => methodRank(a) - methodRank(b)));
  let groups = $derived.by(() => {
    let list = merged;
    if (methodSel) list = list.filter((e) => e.t === methodSel);
    if (riskOnly) list = list.filter(hasRisk);
    const ti = timeIdx >= 0 ? timeIdx : 1;
    const by = new Map();
    for (const e of list) {
      if (!by.has(e.t)) by.set(e.t, []);
      by.get(e.t).push(e);
    }
    return [...by.entries()]
      .sort((a, b) => methodRank(a[0]) - methodRank(b[0]))
      .map(([m, l]) => [m, l.sort((a, b) => rv(b.r[ti]) - rv(a.r[ti]) || a.h - b.h || a.p - b.p)]);
  });

  let locOptions = $derived((region?.locations || []).map((l) => ({ value: l, label: l })));

  // ---- by Pokémon
  let monId = $derived(q.mon ? +q.mon : null);
  let allRegions = $state(null);
  $effect(() => {
    if (mode !== 'mon' || allRegions || !regions.length) return;
    Promise.all(regions.map((r) => loadRegion(r.file))).then((d) => (allRegions = d));
  });
  let monOptions = $derived(
    core ? core.dex.filter((p) => !p.base).map((p) => ({ value: p.id, label: p.name, icon: iconUrl(p), hint: '#' + p.id })) : [],
  );
  let monRows = $derived.by(() => {
    if (!allRegions || !monId || !core) return [];
    const rows = [];
    for (const reg of allRegions)
      for (const loc of reg.locations) for (const e of merge(loc.entries, monId)) rows.push({ region: reg.region, loc: loc.name, ...e });
    const ti = timeIdx >= 0 ? timeIdx : 1;
    return rows.sort((a, b) => REGION_ORDER.indexOf(a.region) - REGION_ORDER.indexOf(b.region) || rv(b.r[ti]) - rv(a.r[ti]));
  });
  let monP = $derived(monId && core ? core.dexById.get(monId) : null);

  const SEASON_OPTS = ['now', ...SEASONS, 'all'];
  const TIME_OPTS = ['now', '0', '1', '2', 'all'];
  const TIME_ICON = ['🌅', '☀️', '🌙'];
  const seasonLabel = (s) => (s === 'now' ? `${t('nmls.now')} (${t('season.' + clockNow.season)})` : s === 'all' ? t('nmls.allSeasons') : t('season.' + s));
  const timeLabel = (s) =>
    s === 'now' ? `${t('nmls.now')} (${TIME_ICON[clockNow.timeIndex]})` : s === 'all' ? t('nmls.allTimes') : `${TIME_ICON[+s]} ${t('time.' + ['morning', 'day', 'night'][+s])}`;
</script>

<div class="head">
  <h1>✨ {t('nmls.name')}</h1>
  <div class="seg">
    <button class:on={mode === 'loc'} onclick={() => setQuery({ mode: '' })}>{t('nmls.byLocation')}</button>
    <button class:on={mode === 'mon'} onclick={() => setQuery({ mode: 'mon' })}>{t('nmls.byPokemon')}</button>
  </div>
</div>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="panel toolbar filters">
    {#if mode === 'loc'}
      <div class="field">
        <span>{t('nmls.region')}</span>
        <div class="seg">
          {#each regions as r}
            <button class:on={r.name === regionName} onclick={() => setQuery({ region: r.name, loc: '', method: '' })}>{r.name}</button>
          {/each}
        </div>
      </div>
      <div class="field loc">
        <span>{t('nmls.location')}</span>
        {#key regionName}
          <Autocomplete options={locOptions} value={locName} placeholder={t('common.search')} limit={200} onselect={(o) => setQuery({ loc: o.value, method: '' })} />
        {/key}
      </div>
    {:else}
      <div class="field loc">
        <span>Pokémon</span>
        <Autocomplete options={monOptions} value={monP?.name || ''} placeholder={t('common.search')} onselect={(o) => setQuery({ mon: o.value })} />
      </div>
    {/if}
    <div class="field">
      <span>{t('nmls.season')}</span>
      <select value={seasonSel} onchange={(e) => setQuery({ season: e.currentTarget.value === 'now' ? '' : e.currentTarget.value })}>
        {#each SEASON_OPTS as s}<option value={s}>{seasonLabel(s)}</option>{/each}
      </select>
    </div>
    <div class="field">
      <span>{t('nmls.time')}</span>
      <select value={timeSel} onchange={(e) => setQuery({ time: e.currentTarget.value === 'now' ? '' : e.currentTarget.value })}>
        {#each TIME_OPTS as s}<option value={s}>{timeLabel(s)}</option>{/each}
      </select>
    </div>
    {#if mode === 'loc'}
      <div class="field">
        <span>{t('nmls.method')}</span>
        <select value={methodSel} onchange={(e) => setQuery({ method: e.currentTarget.value })}>
          <option value="">{t('common.all')}</option>
          {#each methods as m}<option value={m}>{m}</option>{/each}
        </select>
      </div>
      <label class="chk"><input type="checkbox" checked={riskOnly} onchange={(e) => setQuery({ risk: e.currentTarget.checked ? '1' : '' })} /> {t('nmls.riskOnly')}</label>
    {/if}
    <label class="chk"><input type="checkbox" bind:checked={shiny} /> ✨ Shiny</label>
  </div>

  {#if mode === 'loc'}
    {#if !location}
      <p class="muted hint">{regionData ? t('nmls.pickLocation') : t('common.loading')}</p>
      {#if regionData}
        <div class="loclist">
          {#each regionData.locations as l}
            <a href={href('/nmls', { ...q, loc: l.name })} class="chip">{l.name}</a>
          {/each}
        </div>
      {/if}
    {:else if !groups.length}
      <p class="muted hint">{t('nmls.noEncounter')}</p>
    {:else}
      <h2 class="locname">{regionName} — {location.name} <small class="muted">{t('nmls.encounters', { n: groups.reduce((s, g) => s + g[1].length, 0) })}</small></h2>
      {#each groups as [method, list] (method)}
        <section>
          <h3 class="method">{method}</h3>
          <div class="cards">
            {#each list as e (e.p + '|' + e.t + '|' + e.h)}
              <EncounterCard {e} {core} {timeIdx} {shiny} />
            {/each}
          </div>
        </section>
      {/each}
    {/if}
  {:else if !monId}
    <p class="muted hint">{t('nmls.pickPokemon')}</p>
  {:else if !allRegions}
    <p class="muted hint">{t('common.loading')}</p>
  {:else}
    <h2>{t('nmls.where')} {monP?.name} <small class="muted">{t('nmls.encounters', { n: monRows.length })}</small></h2>
    {#if !monRows.length}
      <p class="muted">{t('nmls.noEncounter')}</p>
    {:else}
      <div class="panel tablewrap">
        <table>
          <thead>
            <tr>
              <th>{t('nmls.region')}</th>
              <th>{t('nmls.location')}</th>
              <th>{t('nmls.method')}</th>
              <th>{t('common.level')}</th>
              <th>🌅</th>
              <th>☀️</th>
              <th>🌙</th>
              <th>{t('nmls.season')}</th>
            </tr>
          </thead>
          <tbody>
            {#each monRows as r}
              <tr>
                <td>{r.region}</td>
                <td><a href={href('/nmls', { region: r.region, loc: r.loc })}>{r.loc}</a></td>
                <td>{r.t}{r.h ? ` (${t('nmls.horde', { n: r.h })})` : ''}</td>
                <td>{r.min === r.max ? r.min : `${r.min}–${r.max}`}</td>
                {#each r.r as v, i}<td class:dim={v === '--'} class:cur={i === timeIdx}>{v}</td>{/each}
                <td>{seasonList(r.seasons).map((s) => t('season.' + s)).join(', ')}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  {/if}
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
  }
  h1 {
    margin: 0.5rem 0;
    font-size: 1.6rem;
  }
  .filters {
    position: sticky;
    top: 58px;
    z-index: 30;
    margin: 0.5rem 0 1rem;
  }
  .loc {
    min-width: 240px;
    flex: 1;
  }
  .chk {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    padding-bottom: 0.45rem;
  }
  .hint {
    padding: 1rem 0;
  }
  .loclist {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .loclist a {
    text-decoration: none;
    color: var(--text);
    padding: 0.3rem 0.7rem;
  }
  .loclist a:hover {
    border-color: var(--accent);
  }
  .locname {
    margin-top: 0.5rem;
  }
  .method {
    font-size: 0.85rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--accent);
    margin: 1.2rem 0 0.5rem;
  }
  .cards {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .tablewrap {
    overflow: auto;
    padding: 0;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  th,
  td {
    padding: 0.45rem 0.7rem;
    text-align: left;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
  }
  th {
    color: var(--muted);
    font-weight: 500;
    position: sticky;
    top: 0;
    background: var(--panel);
  }
  td.dim {
    opacity: 0.35;
  }
  td.cur {
    font-weight: 700;
    color: var(--accent);
  }
  @media (max-width: 700px) {
    .filters {
      position: static;
    }
  }
</style>

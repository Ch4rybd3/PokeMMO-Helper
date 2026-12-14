<script>
  import { loadCore, loadRegion } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { href } from '../../lib/router.svelte.js';
  import { settings } from '../../lib/settings.svelte.js';
  import { current, clock, SEASONS, upcomingPeriods, legendariesOf } from '../../lib/clock.svelte.js';
  import Sprite from '../../components/Sprite.svelte';
  import { iconUrl } from '../../lib/pokemon.js';

  const SICON = { SP: '🌸', SU: '🌞', AU: '🍂', WI: '❄️' };
  const TICON = { morning: '🌅', day: '☀️', night: '🌙' };
  const SCOLOR = { SP: '#f7a8d8', SU: '#ffd34d', AU: '#ff9a4d', WI: '#8fd3ff' };

  let c = $derived(current());
  let periods = $derived(upcomingPeriods(clock.now, settings.clockOffset, 9));
  let year = $derived(clock.now.getUTCFullYear());
  let month = $derived(clock.now.getUTCMonth());
  const monthName = (m) => new Date(Date.UTC(2000, m, 15)).toLocaleDateString(settings.lang, { month: 'long', timeZone: 'UTC' });

  let core = $state(null);
  let regions = $state(null);
  let regionSel = $state('');
  loadCore().then(async (cc) => {
    core = cc;
    regions = await Promise.all(cc.meta.regions.map((r) => loadRegion(r.file)));
  });

  function speciesIn(season) {
    const set = new Set();
    for (const reg of regions) {
      if (regionSel && reg.region !== regionSel) continue;
      for (const loc of reg.locations) for (const e of loc.entries) if (e.s === season || e.s === 'ANY') set.add(e.p);
    }
    return set;
  }
  let diff = $derived.by(() => {
    if (!regions) return null;
    const now = speciesIn(c.season);
    const next = speciesIn(c.nextSeason);
    const sort = (ids) => [...ids].map((id) => core.dexById.get(id)).filter(Boolean).sort((a, b) => a.id - b.id);
    return {
      arriving: sort([...next].filter((id) => !now.has(id))),
      leaving: sort([...now].filter((id) => !next.has(id))),
    };
  });
  let legNow = $derived(legendariesOf(month));
  let legNext = $derived(legendariesOf(month + 1));
  const LEG_REGIONS = ['Kanto', 'Johto'];
  const fmtTime = (d) => d.toLocaleTimeString(settings.lang, { hour: '2-digit', minute: '2-digit' });
</script>

<h1>📅 {t('cal.name')}</h1>

<div class="now">
  <div class="panel big" style:--c={SCOLOR[c.season]}>
    <span class="ico">{SICON[c.season]}</span>
    <div>
      <div class="lbl">{t('nmls.season')}</div>
      <b>{t('season.' + c.season)}</b>
      <div class="muted">{t('cal.until', { n: c.seasonEndsInDays, s: t('season.' + c.nextSeason) })}</div>
    </div>
  </div>
  <div class="panel big">
    <span class="ico">{TICON[c.time]}</span>
    <div>
      <div class="lbl">{t('clock.ingame')} · {c.gameTime}</div>
      <b>{t('time.' + c.time)}</b>
      <div class="muted">{t('clock.next', { n: c.nextTimeInRealMin })}</div>
    </div>
  </div>
</div>

{#if core}
  <div class="panel legend">
    <h3>🐦 {t('cal.legendTitle')}</h3>
    <div class="leggrid">
      {#each LEG_REGIONS as reg}
        {@const p = core.dexById.get(legNow[reg])}
        {@const n = core.dexById.get(legNext[reg])}
        <div class="leg">
          <span class="lbl">{reg}</span>
          {#if p}
            <a href={href('/dex', { id: p.id })} class="cur-leg">
              <Sprite {p} size={80} shiny={false} />
              <b>{p.name}</b>
            </a>
          {/if}
          {#if n}
            <a href={href('/dex', { id: n.id })} class="next-leg muted">
              {t('cal.legendNext', { m: monthName((month + 1) % 12) })} <img src={iconUrl(n)} alt="" /> {n.name}
            </a>
          {/if}
        </div>
      {/each}
    </div>
    <p class="muted small">{t('cal.legendNote', { n: c.seasonEndsInDays })}</p>
  </div>
{/if}

<div class="cols">
  <div class="panel">
    <h3>{t('cal.upcoming')}</h3>
    <ul class="periods">
      {#each periods as p}
        <li><span class="t">{fmtTime(p.at)}</span> {TICON[p.time]} {t('time.' + p.time)}</li>
      {/each}
    </ul>
    <p class="muted small">{t('cal.cycle')}</p>
  </div>

  <div class="panel">
    <h3>{t('cal.year', { y: year })}</h3>
    <div class="months">
      {#each Array(12) as _, m}
        {@const s = SEASONS[m % 4]}
        <div class="m" class:cur={m === month} style:--c={SCOLOR[s]}>
          <span class="mn">{monthName(m)}</span>
          <span>{SICON[s]} {t('season.' + s)}</span>
          {#if core}
            {@const lg = legendariesOf(m)}
            <span class="legs">
              {#each LEG_REGIONS as reg}
                {@const p = core.dexById.get(lg[reg])}
                {#if p}<img src={iconUrl(p)} alt={p.name} title="{p.name} ({reg})" />{/if}
              {/each}
            </span>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</div>

<div class="panel">
  <div class="head">
    <h3>{t('cal.changes', { s: t('season.' + c.nextSeason) })}</h3>
    {#if core}
      <select bind:value={regionSel}>
        <option value="">{t('common.all')}</option>
        {#each core.meta.regions as r}<option value={r.name}>{r.name}</option>{/each}
      </select>
    {/if}
  </div>
  {#if !diff}
    <p class="muted">{t('common.loading')}</p>
  {:else}
    <div class="diff">
      <div>
        <h4 class="good">＋ {t('cal.arriving')} ({diff.arriving.length})</h4>
        <div class="mons">
          {#each diff.arriving as p}<a href={href('/nmls', { mode: 'mon', mon: p.id, season: c.nextSeason })} title={p.name}><img src={iconUrl(p)} alt={p.name} /></a>{/each}
        </div>
      </div>
      <div>
        <h4 class="bad">− {t('cal.leaving')} ({diff.leaving.length})</h4>
        <div class="mons">
          {#each diff.leaving as p}<a href={href('/nmls', { mode: 'mon', mon: p.id })} title={p.name}><img src={iconUrl(p)} alt={p.name} /></a>{/each}
        </div>
      </div>
    </div>
    <p class="muted small">{t('cal.diffNote')}</p>
  {/if}
</div>

<style>
  h1 {
    margin: 0.5rem 0 1rem;
    font-size: 1.6rem;
  }
  .now {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  .big {
    display: flex;
    gap: 1rem;
    align-items: center;
    border-left: 5px solid var(--c, var(--accent));
  }
  .big .ico {
    font-size: 3rem;
  }
  .big b {
    font-size: 1.8rem;
  }
  .lbl {
    color: var(--muted);
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .cols {
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 1rem;
    margin: 1rem 0;
  }
  h3 {
    margin: 0 0 0.75rem;
  }
  .periods {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .t {
    display: inline-block;
    min-width: 5.5rem;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
    color: var(--accent);
    font-weight: 600;
  }
  .small {
    font-size: 0.8rem;
  }
  .months {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.4rem;
  }
  .m {
    display: flex;
    flex-direction: column;
    padding: 0.4rem 0.6rem;
    border-radius: 8px;
    background: color-mix(in srgb, var(--c) 12%, transparent);
    border: 1px solid transparent;
    font-size: 0.85rem;
  }
  .m.cur {
    border-color: var(--c);
    box-shadow: 0 0 0 1px var(--c);
  }
  .mn {
    font-weight: 600;
    text-transform: capitalize;
  }
  .legend {
    margin-top: 1rem;
  }
  .leggrid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  .leg {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .cur-leg {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--text);
    text-decoration: none;
    font-size: 1.3rem;
  }
  .cur-leg:hover b {
    color: var(--accent);
  }
  .next-leg {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    font-size: 0.85rem;
    text-decoration: none;
  }
  .next-leg img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  .legs {
    display: flex;
    margin-top: 0.1rem;
  }
  .legs img {
    width: 28px;
    height: 28px;
    image-rendering: pixelated;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .diff {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  h4 {
    margin: 0 0 0.4rem;
  }
  .good {
    color: var(--good);
  }
  .bad {
    color: var(--bad);
  }
  .mons {
    display: flex;
    flex-wrap: wrap;
  }
  .mons img {
    width: 40px;
    height: 40px;
    image-rendering: pixelated;
  }
  @media (max-width: 800px) {
    .now,
    .leggrid,
    .cols,
    .diff {
      grid-template-columns: 1fr;
    }
    .months {
      grid-template-columns: repeat(3, 1fr);
    }
  }
</style>

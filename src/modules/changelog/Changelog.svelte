<script>
  import { loadCore, loadJson } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { href } from '../../lib/router.svelte.js';
  import { STATS, iconUrl } from '../../lib/pokemon.js';

  let core = $state(null);
  let log = $state(null);
  loadCore().then((c) => (core = c));
  loadJson('changelog.json')
    .then((c) => (log = c))
    .catch(() => (log = []));

  const mv = (id) => core.movesById.get(id)?.name || `#${id}`;
  const lvMove = (s) => {
    const [l, id] = s.split(':');
    return `${mv(+id)} (Lv. ${l})`;
  };
  function groupEnc(list) {
    const map = new Map();
    for (const e of list) {
      const k = `${e.region} — ${e.loc}`;
      if (!map.has(k)) map.set(k, new Map());
      const g = map.get(k);
      const kk = `${e.p}|${e.t}`;
      if (!g.has(kk)) g.set(kk, { p: e.p, t: e.t, s: new Set() });
      g.get(kk).s.add(e.s);
    }
    return [...map.entries()].map(([k, g]) => [k, [...g.values()]]);
  }
  const fmtVal = (k, v) => (Array.isArray(v) ? (k === 'stats' || k === 'ev' ? v.join('/') : v.filter(Boolean).join(', ')) : String(v));
</script>

<h1>📰 {t('log.name')}</h1>
<p class="muted">{t('log.desc')}</p>

{#if !core || !log}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="panel version">
    <b>{t('log.current')}</b>
    <span>dump {new Date(core.meta.importedAt).toLocaleString()} · <code>{core.meta.hash}</code></span>
    <span class="muted">{core.meta.counts.species} Pokémon · {core.meta.counts.moves} moves · {core.meta.counts.encounters.toLocaleString()} encounters</span>
  </div>

  {#if !log.length}
    <p class="muted">{t('home.noChanges')}</p>
  {/if}

  {#each log as entry, i}
    <section class="panel entry">
      <h2>{new Date(entry.date).toLocaleDateString()} <small class="muted"><code>{entry.prevHash || '?'}</code> → <code>{entry.hash}</code></small></h2>
      <div class="sums">
        <span class="chip good">+{entry.added.length} {t('log.encounters')}</span>
        <span class="chip bad">−{entry.removed.length} {t('log.encounters')}</span>
        <span class="chip">{entry.newSpecies.length} {t('log.newSpecies')}</span>
        <span class="chip">{entry.speciesChanges?.length || 0} {t('log.speciesChanged')}</span>
        <span class="chip">{entry.moveChanges?.length || 0} {t('log.movesChanged')}</span>
      </div>

      {#if entry.newSpecies.length}
        <h3>{t('log.newSpecies')}</h3>
        <div class="mons">{#each entry.newSpecies as id}{@const p = core.dexById.get(id)}{#if p}<a href={href('/dex', { id })}><img src={iconUrl(p)} alt={p.name} title={p.name} /></a>{/if}{/each}</div>
      {/if}

      {#if entry.speciesChanges?.length}
        <h3>{t('log.speciesChanged')}</h3>
        <div class="changes">
          {#each entry.speciesChanges as c}
            {@const p = core.dexById.get(c.id)}
            <div class="ch">
              <a href={href('/dex', { id: c.id })} class="mon">{#if p}<img src={iconUrl(p)} alt="" />{/if}<b>{p?.name || '#' + c.id}</b></a>
              <ul>
                {#each Object.entries(c.fields) as [k, [a, b]]}
                  {#if k === 'stats'}
                    <li>Stats : {#each b as v, si}{#if v !== a[si]}<span class="stat">{STATS[si]} {a[si]} → <b class={v > a[si] ? 'good' : 'bad'}>{v}</b></span>{/if}{/each}</li>
                  {:else}
                    <li>{k} : <s class="muted">{fmtVal(k, a)}</s> → <b>{fmtVal(k, b)}</b></li>
                  {/if}
                {/each}
                {#if c.lvAdd.length}<li class="good">+ {c.lvAdd.map(lvMove).join(', ')}</li>{/if}
                {#if c.lvRem.length}<li class="bad">− {c.lvRem.map(lvMove).join(', ')}</li>{/if}
                {#if c.eggAdd.length}<li class="good">+ Egg : {c.eggAdd.map(mv).join(', ')}</li>{/if}
                {#if c.eggRem.length}<li class="bad">− Egg : {c.eggRem.map(mv).join(', ')}</li>{/if}
                {#if c.tmAdd.length}<li class="good">+ TM/Tutor : {c.tmAdd.map(mv).join(', ')}</li>{/if}
                {#if c.tmRem.length}<li class="bad">− TM/Tutor : {c.tmRem.map(mv).join(', ')}</li>{/if}
              </ul>
            </div>
          {/each}
        </div>
      {/if}

      {#if entry.moveChanges?.length}
        <h3>{t('log.movesChanged')}</h3>
        <ul class="mvch">
          {#each entry.moveChanges as c}
            <li>
              <b>{mv(c.id)}</b>
              {#if c.added}<span class="good">{t('log.new')}</span>{:else}{#each Object.entries(c.fields) as [k, [a, b]]}<span class="f">{k}: <s class="muted">{a}</s> → <b>{b}</b></span>{/each}{/if}
            </li>
          {/each}
        </ul>
      {/if}

      {#each [['added', 'good', '+'], ['removed', 'bad', '−']] as [key, cls, sign]}
        {#if entry[key].length}
          <details open={i === 0 && entry[key].length < 60}>
            <summary><h3 class={cls}>{sign} {t('log.' + key)} ({entry[key].length})</h3></summary>
            <div class="enc">
              {#each groupEnc(entry[key]) as [loc, list]}
                <div><b>{loc}</b> {#each list as e}{@const p = core.dexById.get(e.p)}<span class="chip">{#if p}<img src={iconUrl(p)} alt="" />{/if}{p?.name} · {e.t} · {[...e.s].map((s) => t('season.' + s)).join('/')}</span>{/each}</div>
              {/each}
            </div>
          </details>
        {/if}
      {/each}
    </section>
  {/each}
{/if}

<style>
  h1 {
    margin: 0.5rem 0 0.25rem;
    font-size: 1.6rem;
  }
  .version {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    align-items: center;
    margin: 1rem 0;
  }
  .entry {
    margin-bottom: 1rem;
  }
  .entry h2 {
    margin: 0 0 0.5rem;
  }
  h3 {
    margin: 1rem 0 0.4rem;
    font-size: 1rem;
    display: inline-block;
  }
  summary {
    cursor: pointer;
  }
  .sums {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .good {
    color: var(--good);
  }
  .bad {
    color: var(--bad);
  }
  .mons img,
  .mon img,
  .chip img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  .chip img {
    width: 24px;
    height: 24px;
  }
  .changes {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 0.5rem;
  }
  .ch {
    background: var(--panel-2);
    border-radius: 8px;
    padding: 0.5rem 0.7rem;
  }
  .ch ul,
  .mvch {
    margin: 0.3rem 0 0;
    padding-left: 1.1rem;
    font-size: 0.86rem;
  }
  .mon {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--text);
    text-decoration: none;
  }
  .stat {
    margin-right: 0.6rem;
  }
  .f {
    margin-left: 0.6rem;
  }
  .enc {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    font-size: 0.85rem;
  }
  .enc div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-items: center;
  }
</style>

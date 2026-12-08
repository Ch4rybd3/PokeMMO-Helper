<script>
  import { loadCore } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { route, setQuery, href } from '../../lib/router.svelte.js';
  import { TYPES, TYPE_COLORS, iconUrl } from '../../lib/pokemon.js';
  import { total } from '../../lib/dexutil.js';
  import { learnMethods, onlyByEgg } from '../../lib/learn.js';
  import Autocomplete from '../../components/Autocomplete.svelte';
  import TypeBadge from '../../components/TypeBadge.svelte';

  let core = $state(null);
  loadCore().then((c) => (core = c));

  let ids = $derived(
    (route.query.m || '')
      .split(',')
      .map((x) => +x)
      .filter(Boolean)
      .slice(0, 4),
  );
  let slots = $derived([0, 1, 2, 3].map((i) => (core && ids[i] ? core.movesById.get(ids[i]) : null)));
  let type = $derived(route.query.type || '');
  let forms = $derived(route.query.forms === '1');

  function setSlot(i, id) {
    const next = [0, 1, 2, 3].map((k) => (k === i ? id : ids[k] || 0));
    setQuery({ m: next.filter(Boolean).join(',') });
  }

  let moveOptions = $derived(
    core ? core.moves.map((m) => ({ value: m.id, label: m.name, hint: `${m.type} · ${m.cat}${m.pow ? ' · ' + m.pow : ''}` })).sort((a, b) => a.label.localeCompare(b.label)) : [],
  );
  let chosen = $derived(slots.filter(Boolean));

  let results = $derived.by(() => {
    if (!core || !chosen.length) return [];
    const rows = [];
    for (const p of core.dex) {
      if (!forms && p.base) continue;
      if (type && !p.types.includes(type)) continue;
      const methods = chosen.map((m) => learnMethods(p, m.id, core));
      if (methods.some((x) => !x.length)) continue;
      const eggOnly = methods.filter(onlyByEgg).length;
      rows.push({ p, methods, eggOnly });
    }
    return rows.sort((a, b) => a.eggOnly - b.eggOnly || total(b.p) - total(a.p));
  });

  const LABEL = { level: 'Lv.', egg: 'Egg', tutor: 'Tutor', tm: 'TM', other: 'Special' };
  const badge = (m) => (m.kind === 'level' ? `Lv. ${m.level}` : LABEL[m.kind]) + (m.via ? ` (${m.via})` : '');
</script>

<h1>🔎 {t('mf.name')}</h1>
<p class="muted">{t('mf.desc')}</p>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="slots">
    {#each slots as mv, i}
      <div class="panel slot" style:--c={mv ? TYPE_COLORS[mv.type] : 'var(--border)'}>
        <div class="row">
          {#key ids[i]}
            <Autocomplete options={moveOptions} value={mv?.name || ''} placeholder="{t('dex.move')} {i + 1}" onselect={(o) => setSlot(i, o.value)} />
          {/key}
          {#if mv}<button class="icon ghost" onclick={() => setSlot(i, 0)}>✕</button>{/if}
        </div>
        {#if mv}
          <div class="mvinfo">
            <TypeBadge type={mv.type} small />
            <span>{mv.cat}</span>
            <span>{mv.pow || '—'} BP</span>
            <span>{mv.acc || '—'}%</span>
            <span>{mv.pp} PP</span>
            {#if mv.prio}<span>prio {mv.prio > 0 ? '+' : ''}{mv.prio}</span>{/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>

  <div class="toolbar filt">
    <label class="field">
      <span>Type</span>
      <select value={type} onchange={(e) => setQuery({ type: e.currentTarget.value })}>
        <option value="">{t('common.all')}</option>
        {#each TYPES as ty}<option>{ty}</option>{/each}
      </select>
    </label>
    <label class="chk"><input type="checkbox" checked={forms} onchange={(e) => setQuery({ forms: e.currentTarget.checked ? '1' : '' })} /> {t('dex.forms')}</label>
    {#if chosen.length}<span class="muted count">{t('mf.results', { n: results.length })}</span>{/if}
  </div>

  {#if !chosen.length}
    <p class="muted">{t('mf.pick')}</p>
  {:else if !results.length}
    <p class="muted">{t('mf.none')}</p>
  {:else}
    <div class="panel tablewrap">
      <table>
        <thead>
          <tr>
            <th>{t('dex.pokemon')}</th>
            <th>Type</th>
            {#each chosen as m}<th style:--c={TYPE_COLORS[m.type]} class="mh">{m.name}</th>{/each}
            <th>{t('mf.constraints')}</th>
            <th class="num">BST</th>
          </tr>
        </thead>
        <tbody>
          {#each results as r (r.p.id)}
            <tr>
              <td><a class="mon" href={href('/dex', { id: r.p.id })}><img src={iconUrl(r.p)} alt="" loading="lazy" />{r.p.name}</a></td>
              <td><span class="types">{#each r.p.types as ty}<TypeBadge type={ty} small />{/each}</span></td>
              {#each r.methods as ms}
                <td>
                  {#each ms as m}<span class="b b-{m.kind}" class:via={m.via}>{badge(m)}</span>{/each}
                </td>
              {/each}
              <td class="small">
                {#if r.eggOnly >= 2}
                  <span class="warn">⚠ {t('mf.multiEgg', { n: r.eggOnly })}</span>
                {:else if r.eggOnly === 1}
                  <span class="muted">{t('mf.oneEgg')}</span>
                  <a href={href('/eggchain', { mon: r.p.base || r.p.id, move: r.methods.findIndex(onlyByEgg) >= 0 ? chosen[r.methods.findIndex(onlyByEgg)].id : '' })}>🧬</a>
                {:else}
                  <span class="good">✓</span>
                {/if}
              </td>
              <td class="num">{total(r.p)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{/if}

<style>
  h1 {
    margin: 0.5rem 0 0.25rem;
    font-size: 1.6rem;
  }
  .slots {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 0.75rem;
    margin: 1rem 0;
  }
  .slot {
    padding: 0.6rem;
    border-left: 4px solid var(--c);
  }
  .row {
    display: flex;
    gap: 0.3rem;
    align-items: center;
  }
  .row :global(.ac) {
    flex: 1;
  }
  .mvinfo {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
    margin-top: 0.4rem;
    font-size: 0.8rem;
    color: var(--muted);
  }
  .filt {
    margin-bottom: 0.75rem;
  }
  .chk {
    display: flex;
    gap: 0.35rem;
    align-items: center;
    padding-bottom: 0.45rem;
  }
  .count {
    margin-left: auto;
    padding-bottom: 0.45rem;
  }
  .tablewrap {
    padding: 0;
    overflow: auto;
    max-height: calc(100vh - 320px);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.86rem;
  }
  th,
  td {
    padding: 0.3rem 0.55rem;
    border-bottom: 1px solid var(--border);
    text-align: left;
    white-space: nowrap;
  }
  th {
    position: sticky;
    top: 0;
    background: var(--panel);
    color: var(--muted);
    font-weight: 500;
  }
  .mh {
    border-bottom: 3px solid var(--c);
    color: var(--text);
  }
  .num {
    text-align: right;
  }
  .mon {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--text);
    text-decoration: none;
    font-weight: 600;
  }
  .mon img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  .types {
    display: inline-flex;
    gap: 0.2rem;
  }
  .b {
    display: inline-block;
    font-size: 0.72rem;
    padding: 0.05rem 0.35rem;
    border-radius: 4px;
    margin-right: 0.2rem;
    background: var(--panel-2);
    border: 1px solid var(--border);
  }
  .b-level {
    color: var(--good);
  }
  .b-egg {
    color: #ff9ad5;
  }
  .b-tutor {
    color: #6cc5ff;
  }
  .b-tm {
    color: var(--accent);
  }
  .b.via {
    opacity: 0.7;
    font-style: italic;
  }
  .small {
    font-size: 0.8rem;
  }
  .warn {
    color: var(--warn);
  }
  .good {
    color: var(--good);
  }
</style>

<script>
  import { loadCore } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { settings, resetCosts } from '../../lib/settings.svelte.js';
  import { route, setQuery, href } from '../../lib/router.svelte.js';
  import { STATS, NATURES, natureLabel, iconUrl, fmtMoney, genderLabel, TYPE_COLORS } from '../../lib/pokemon.js';
  import { plan, NATURE, BRACES } from '../../lib/breeding.js';
  import Autocomplete from '../../components/Autocomplete.svelte';
  import Sprite from '../../components/Sprite.svelte';
  import TypeBadge from '../../components/TypeBadge.svelte';
  import ItemIcon from '../../components/ItemIcon.svelte';

  let core = $state(null);
  loadCore().then((c) => (core = c));

  // URL-backed so a plan can be shared: #/breed?mon=445&iv=HP,Atk,Spe&nat=Jolly
  let q = $derived(route.query);
  let monId = $derived(q.mon ? +q.mon : null);
  let stats = $derived(q.iv === undefined ? ['HP', 'Atk', 'Def', 'SpD', 'Spe'] : q.iv ? q.iv.split(',').filter((s) => STATS.includes(s)) : []);
  let nature = $derived(q.nat || '');
  let finalGender = $derived(q.fg === '1');

  let p = $derived(monId && core ? core.dexById.get(monId) : null);
  let genderless = $derived(p ? p.gender === 255 : false);
  let result = $derived(plan({ stats: STATS.filter((s) => stats.includes(s)), natured: !!nature, finalGender, genderless, costs: settings.costs }));

  const toggleStat = (s) => {
    const next = stats.includes(s) ? stats.filter((x) => x !== s) : [...stats, s];
    setQuery({ iv: STATS.filter((x) => next.includes(x)).join(',') });
  };

  let monOptions = $derived(
    core ? core.dex.filter((d) => !d.base && !d.egg.includes('cannot breed')).map((d) => ({ value: d.id, label: d.name, icon: iconUrl(d), hint: '#' + d.id })) : [],
  );

  const attrLabel = (a) => (a === NATURE ? nature || 'Nature' : a);
  const itemFor = (a) => (a === NATURE ? core?.item('Everstone') : core?.item(BRACES[a]));
  const STAT_COLORS = { HP: '#ff5959', Atk: '#f5ac78', Def: '#fae078', SpA: '#9db7f5', SpD: '#a7db8d', Spe: '#fa92b2', [NATURE]: '#c9a0ff' };

  // Egg moves → possible fathers
  let eggMoves = $derived.by(() => {
    if (!p || !core) return [];
    const groups = p.egg.filter((g) => g !== 'cannot breed' && g !== 'genderless');
    const fathers = core.dex.filter((d) => !d.base && d.id !== p.id && d.gender !== 254 && d.gender !== 255 && d.egg.some((g) => groups.includes(g)));
    return p.egm
      .map((id) => core.movesById.get(id))
      .filter(Boolean)
      .map((m) => ({
        m,
        direct: fathers.filter((f) => f.lv.some(([, id]) => id === m.id)),
        chain: fathers.filter((f) => !f.lv.some(([, id]) => id === m.id) && f.egm.includes(m.id)),
      }));
  });
</script>

<h1>🥚 {t('breed.name')}</h1>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="layout">
    <div class="side">
      <div class="panel">
        <div class="field">
          <span>{t('breed.species')}</span>
          <Autocomplete options={monOptions} value={p?.name || ''} placeholder={t('common.search')} onselect={(o) => setQuery({ mon: o.value })} />
        </div>
        {#if p}
          <div class="mon">
            <Sprite {p} size={96} />
            <div>
              <b>{p.name}</b>
              <div class="types">{#each p.types as ty}<TypeBadge type={ty} small />{/each}</div>
              <div class="muted small">{genderLabel(p.gender)}</div>
              <div class="muted small">{t('breed.eggGroups')}: {p.egg.join(', ')}</div>
            </div>
          </div>
          {#if genderless}<p class="note">{t('breed.genderless')}</p>{/if}
        {/if}

        <div class="field">
          <span>{t('breed.ivs')} ({stats.length})</span>
          <div class="stats">
            {#each STATS as s}
              <button class="stat" class:on={stats.includes(s)} style:--c={STAT_COLORS[s]} onclick={() => toggleStat(s)}>{s}</button>
            {/each}
          </div>
        </div>
        <div class="field">
          <span>{t('breed.natured')}</span>
          <select value={nature} onchange={(e) => setQuery({ nat: e.currentTarget.value })}>
            <option value="">{t('common.none')}</option>
            {#each NATURES as n}<option value={n[0]}>{natureLabel(n)}</option>{/each}
          </select>
        </div>
        <label class="chk"><input type="checkbox" checked={finalGender} onchange={(e) => setQuery({ fg: e.currentTarget.checked ? '1' : '' })} /> {t('breed.finalGender')}</label>
      </div>

      <div class="panel">
        <h3>{t('breed.costs')}</h3>
        <div class="costs">
          <label class="field"><span>{t('breed.brace')}</span><input type="number" min="0" step="500" bind:value={settings.costs.brace} /></label>
          <label class="field"><span>{t('breed.everstone')}</span><input type="number" min="0" step="500" bind:value={settings.costs.everstone} /></label>
          <label class="field"><span>{t('breed.gender')}</span><input type="number" min="0" step="500" bind:value={settings.costs.gender} /></label>
          <label class="field"><span>{t('breed.base')}</span><input type="number" min="0" step="500" bind:value={settings.costs.base} /></label>
          <label class="field"><span>{t('breed.naturedBase')}</span><input type="number" min="0" step="500" bind:value={settings.costs.natured} /></label>
        </div>
        <p class="muted small">{t('breed.costsNote')} <button class="ghost small" onclick={resetCosts}>{t('common.reset')}</button></p>
      </div>
    </div>

    <div class="main">
      {#if !result}
        <p class="muted">{t('breed.pickIvs')}</p>
      {:else}
        <div class="panel summary">
          <div class="big"><span>{t('breed.total')}</span><b>{fmtMoney(result.cost)}</b></div>
          {#if result.parentCost}<div class="big"><span>{t('breed.totalWithParents')}</span><b>{fmtMoney(result.total)}</b></div>{/if}
          <div><span>{t('breed.parents')}</span><b>{result.parents}</b></div>
          <div><span>{t('breed.breeds')}</span><b>{result.breeds}</b></div>
          <div><span>{t('breed.braces')}</span><b>{result.braces}</b> <small class="muted">× {fmtMoney(settings.costs.brace)}</small></div>
          <div><span>{t('breed.everstones')}</span><b>{result.everstones}</b> <small class="muted">× {fmtMoney(settings.costs.everstone)}</small></div>
          <div><span>{t('breed.genders')}</span><b>{result.genders}</b> <small class="muted">× {fmtMoney(settings.costs.gender)}</small></div>
        </div>

        <h2>{t('breed.shopping')}</h2>
        <div class="shop">
          {#each Object.entries(result.leaves) as [a, n]}
            <div class="panel leaf" style:--c={STAT_COLORS[a]}>
              <b>{n}×</b>
              {a === NATURE ? t('breed.leafNature', { n: nature }) : t('breed.leaf31', { s: a })}
              <ItemIcon item={itemFor(a)} />
            </div>
          {/each}
        </div>

        <h2>{t('breed.tree')}</h2>
        <div class="panel tree">
          {#each result.rows as row, d}
            <div class="row" style:--n={row.length}>
              {#each row as node}
                <div class="node" class:leafnode={!node.children} class:root={d === 0}>
                  <div class="attrs">
                    {#each node.attrs as a}<span class="a" style:--c={STAT_COLORS[a]}>{attrLabel(a)}</span>{/each}
                  </div>
                  {#if node.item}
                    <div class="holds" title={itemFor(node.item)?.name}>
                      <img src="./sprites/items/{itemFor(node.item)?.icon}.png" alt="" />
                    </div>
                  {/if}
                </div>
              {/each}
            </div>
          {/each}
        </div>

        {#if p}
          <h2>{t('breed.eggMoves')} <a class="small" href={href('/eggchain', { mon: p.id })}>🧬 {t('egg.name')} →</a></h2>
          {#if !eggMoves.length}
            <p class="muted">{t('breed.noEggMoves')}</p>
          {:else}
            <div class="eggmoves">
              {#each eggMoves as em}
                <details class="panel em">
                  <summary>
                    <span class="mv" style:--c={TYPE_COLORS[em.m.type]}>{em.m.name}</span>
                    <small class="muted">{em.direct.length} · {em.chain.length}</small>
                  </summary>
                  {#if em.direct.length}
                    <div class="small muted">{t('breed.learnBy')}</div>
                    <div class="fathers">{#each em.direct as f}<img src={iconUrl(f)} alt={f.name} title={f.name} />{/each}</div>
                  {/if}
                  {#if em.chain.length}
                    <div class="small muted">{t('breed.chain')}</div>
                    <div class="fathers">{#each em.chain as f}<img src={iconUrl(f)} alt={f.name} title={f.name} />{/each}</div>
                  {/if}
                </details>
              {/each}
            </div>
          {/if}
        {/if}
      {/if}
    </div>
  </div>
{/if}

<style>
  h1 {
    margin: 0.5rem 0 1rem;
    font-size: 1.6rem;
  }
  .layout {
    display: grid;
    grid-template-columns: 340px 1fr;
    gap: 1rem;
    align-items: start;
  }
  .side {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .side .panel {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .side h3 {
    margin: 0;
  }
  .mon {
    display: flex;
    gap: 0.6rem;
    align-items: center;
  }
  .types {
    display: flex;
    gap: 0.25rem;
    margin: 0.2rem 0;
  }
  .small {
    font-size: 0.8rem;
  }
  .note {
    font-size: 0.85rem;
    color: var(--warn);
    margin: 0;
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.35rem;
  }
  .stat {
    font-weight: 600;
  }
  .stat.on {
    background: color-mix(in srgb, var(--c) 30%, transparent);
    border-color: var(--c);
  }
  .chk {
    display: flex;
    gap: 0.4rem;
    align-items: center;
    font-size: 0.9rem;
  }
  .costs {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .summary {
    display: flex;
    flex-wrap: wrap;
    gap: 1.5rem;
  }
  .summary div {
    display: flex;
    flex-direction: column;
  }
  .summary span {
    color: var(--muted);
    font-size: 0.8rem;
  }
  .summary b {
    font-size: 1.3rem;
  }
  .summary .big b {
    font-size: 1.8rem;
    color: var(--accent);
  }
  .shop {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .leaf {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    padding: 0.5rem 0.8rem;
    border-left: 4px solid var(--c);
  }
  .tree {
    overflow-x: auto;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .row {
    display: grid;
    grid-template-columns: repeat(var(--n), minmax(56px, 1fr));
    gap: 0.3rem;
    min-width: calc(var(--n) * 60px);
  }
  .node {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    padding: 0.3rem 0.2rem;
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .node.root {
    border-color: var(--accent);
  }
  .attrs {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px;
  }
  .a {
    font-size: 0.66rem;
    font-weight: 700;
    padding: 0 0.25rem;
    border-radius: 3px;
    background: var(--c);
    color: #1a1a1a;
  }
  .holds img {
    width: 22px;
    height: 22px;
    image-rendering: pixelated;
  }
  .eggmoves {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 0.5rem;
  }
  .em {
    padding: 0.5rem 0.75rem;
  }
  .em summary {
    cursor: pointer;
    display: flex;
    justify-content: space-between;
  }
  .mv {
    border-left: 3px solid var(--c);
    padding-left: 0.4rem;
    font-weight: 600;
  }
  .fathers {
    display: flex;
    flex-wrap: wrap;
  }
  .fathers img {
    width: 36px;
    height: 36px;
    image-rendering: pixelated;
  }
  @media (max-width: 900px) {
    .layout {
      grid-template-columns: 1fr;
    }
  }
</style>

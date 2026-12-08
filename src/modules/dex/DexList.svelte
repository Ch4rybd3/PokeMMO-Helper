<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { route, setQuery, href } from '../../lib/router.svelte.js';
  import { TYPES, STATS, iconUrl } from '../../lib/pokemon.js';
  import { GENS, genOf, total, eggLabel } from '../../lib/dexutil.js';
  import TypeBadge from '../../components/TypeBadge.svelte';

  let { core } = $props();
  let q = $derived(route.query);
  let search = $state('');
  let type = $derived(q.type || '');
  let egg = $derived(q.egg || '');
  let gen = $derived(q.gen || '');
  let item = $derived(q.item ? +q.item : null);
  let forms = $derived(q.forms === '1');
  let sort = $derived(q.sort || 'id');
  let desc = $derived(q.desc === '1');

  let eggGroups = $derived([...new Set(core.dex.flatMap((p) => p.egg))].sort());
  let itemName = $derived(item ? core.itemById(item)?.name : '');

  const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const key = (p) => (sort === 'id' ? p.id : sort === 'name' ? p.name : sort === 'bst' ? total(p) : p.stats[STATS.indexOf(sort)]);

  let list = $derived.by(() => {
    const s = norm(search.trim());
    let l = core.dex.filter(
      (p) =>
        (forms || !p.base) &&
        (!s || norm(p.name).includes(s) || String(p.id) === s) &&
        (!type || p.types.includes(type)) &&
        (!egg || p.egg.includes(egg)) &&
        (!gen || genOf(p.base || p.id) === +gen) &&
        (!item || p.held.includes(item)),
    );
    l = [...l].sort((a, b) => {
      const ka = key(a);
      const kb = key(b);
      const c = typeof ka === 'string' ? ka.localeCompare(kb) : ka - kb;
      return (desc ? -c : c) || a.id - b.id;
    });
    return l;
  });

  function sortBy(k) {
    if (sort === k) setQuery({ desc: desc ? '' : '1' });
    else setQuery({ sort: k === 'id' ? '' : k, desc: ['id', 'name'].includes(k) ? '' : '1' });
  }
</script>

<h1>📕 {t('dex.name')}</h1>

<div class="panel toolbar">
  <label class="field grow">
    <span>{t('common.search')}</span>
    <input type="search" bind:value={search} placeholder="Garchomp, 445…" />
  </label>
  <label class="field">
    <span>Type</span>
    <select value={type} onchange={(e) => setQuery({ type: e.currentTarget.value })}>
      <option value="">{t('common.all')}</option>
      {#each TYPES as ty}<option>{ty}</option>{/each}
    </select>
  </label>
  <label class="field">
    <span>{t('breed.eggGroups')}</span>
    <select value={egg} onchange={(e) => setQuery({ egg: e.currentTarget.value })}>
      <option value="">{t('common.all')}</option>
      {#each eggGroups as g}<option value={g}>{eggLabel(g)}</option>{/each}
    </select>
  </label>
  <label class="field">
    <span>Gen</span>
    <select value={gen} onchange={(e) => setQuery({ gen: e.currentTarget.value })}>
      <option value="">{t('common.all')}</option>
      {#each GENS as [g]}<option value={g}>{g}</option>{/each}
    </select>
  </label>
  <label class="chk"><input type="checkbox" checked={forms} onchange={(e) => setQuery({ forms: e.currentTarget.checked ? '1' : '' })} /> {t('dex.forms')}</label>
  {#if item}
    <span class="chip">{t('nmls.held')}: {itemName} <button class="ghost icon" onclick={() => setQuery({ item: '' })}>✕</button></span>
  {/if}
  <span class="muted count">{list.length} Pokémon</span>
</div>

<div class="panel tablewrap">
  <table>
    <thead>
      <tr>
        <th class="s" onclick={() => sortBy('id')}>#</th>
        <th class="s" onclick={() => sortBy('name')}>{t('dex.pokemon')}</th>
        <th>Type</th>
        <th>{t('nmls.abilities')}</th>
        {#each STATS as s}<th class="s num" onclick={() => sortBy(s)}>{s}</th>{/each}
        <th class="s num" onclick={() => sortBy('bst')}>{t('dex.total')}</th>
      </tr>
    </thead>
    <tbody>
      {#each list as p (p.id)}
        <tr>
          <td class="muted">{p.id}</td>
          <td>
            <a href={href('/dex', { id: p.id })} class="mon"><img src={iconUrl(p)} alt="" loading="lazy" />{p.name}</a>
          </td>
          <td class="types">{#each p.types as ty}<TypeBadge type={ty} small />{/each}</td>
          <td class="ab">{p.abilities.filter(Boolean).join(' · ')}</td>
          {#each p.stats as v}<td class="num" style:--v={Math.min(v, 180) / 180}>{v}</td>{/each}
          <td class="num"><b>{total(p)}</b></td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  h1 {
    margin: 0.5rem 0 1rem;
    font-size: 1.6rem;
  }
  .grow {
    flex: 1;
    min-width: 200px;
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
    margin-top: 1rem;
    padding: 0;
    overflow: auto;
    max-height: calc(100vh - 260px);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.88rem;
  }
  th,
  td {
    padding: 0.25rem 0.55rem;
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
    z-index: 1;
  }
  th.s {
    cursor: pointer;
  }
  th.s:hover {
    color: var(--accent);
  }
  .num {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  td.num {
    background: linear-gradient(90deg, transparent calc(100% - var(--v, 0) * 100%), color-mix(in srgb, var(--accent) 12%, transparent) 0);
  }
  .mon {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    color: var(--text);
    text-decoration: none;
    font-weight: 600;
  }
  .mon:hover {
    color: var(--accent);
  }
  .mon img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  .types {
    display: flex;
    gap: 0.2rem;
  }
  td.types {
    display: table-cell;
  }
  .ab {
    font-size: 0.8rem;
    color: var(--muted);
  }
</style>

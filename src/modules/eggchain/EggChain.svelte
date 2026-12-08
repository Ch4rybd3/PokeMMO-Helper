<script>
  import { loadCore } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { route, setQuery, href } from '../../lib/router.svelte.js';
  import { TYPE_COLORS, iconUrl, genderLabel } from '../../lib/pokemon.js';
  import { eggLabel } from '../../lib/dexutil.js';
  import { chainDistances, fathersFor } from '../../lib/eggchain.js';
  import Autocomplete from '../../components/Autocomplete.svelte';
  import Sprite from '../../components/Sprite.svelte';
  import FatherList from './FatherList.svelte';

  let core = $state(null);
  loadCore().then((c) => (core = c));

  let target = $derived(core && route.query.mon ? core.dexById.get(+route.query.mon) : null);
  let moveId = $derived(route.query.move ? +route.query.move : null);
  let move = $derived(core && moveId ? core.movesById.get(moveId) : null);

  let options = $derived(
    core ? core.dex.filter((p) => !p.base && !p.pre && p.egm.length).map((p) => ({ value: p.id, label: p.name, icon: iconUrl(p), hint: '#' + p.id })) : [],
  );
  let eggMoves = $derived(target ? target.egm.map((id) => core.movesById.get(id)).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name)) : []);
  let dist = $derived(core && move ? chainDistances(move.id, core) : null);
  let fathers = $derived(target && dist ? fathersFor(target, dist, core) : []);
</script>

<h1>🧬 {t('egg.name')}</h1>
<p class="muted">{t('egg.desc')}</p>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="panel toolbar">
    <label class="field grow">
      <span>{t('egg.target')}</span>
      <Autocomplete {options} value={target?.name || ''} placeholder={t('common.search')} onselect={(o) => setQuery({ mon: o.value, move: '' })} />
    </label>
  </div>

  {#if target}
    <div class="panel targ">
      <Sprite p={target} size={80} />
      <div>
        <h2>{target.name}</h2>
        <div class="muted small">{target.egg.map(eggLabel).join(', ')} · {genderLabel(target.gender)}</div>
      </div>
    </div>

    <h3>{t('dex.egg')}</h3>
    {#if !eggMoves.length}
      <p class="muted">{t('breed.noEggMoves')}</p>
    {:else}
      <div class="moves">
        {#each eggMoves as m}
          <button class:on={m.id === moveId} style:--c={TYPE_COLORS[m.type]} onclick={() => setQuery({ move: m.id })}>{m.name}</button>
        {/each}
      </div>
    {/if}

    {#if move}
      <h3>{t('egg.fathers', { move: move.name })}</h3>
      {#if !fathers.length}
        <p class="muted">{t('egg.none')}</p>
      {:else}
        <p class="muted small">{t('egg.howto')}</p>
        <FatherList {fathers} {dist} {core} depth={0} />
      {/if}
    {/if}
  {/if}
{/if}

<style>
  h1 {
    margin: 0.5rem 0 0.25rem;
    font-size: 1.6rem;
  }
  .grow {
    flex: 1;
    max-width: 420px;
  }
  .toolbar {
    margin: 1rem 0;
  }
  .targ {
    display: flex;
    gap: 1rem;
    align-items: center;
  }
  .targ h2 {
    margin: 0;
  }
  .small {
    font-size: 0.85rem;
  }
  .moves {
    display: flex;
    flex-wrap: wrap;
    gap: 0.35rem;
  }
  .moves button {
    border-left: 4px solid var(--c);
  }
  .moves button.on {
    background: var(--accent-soft);
    border-color: var(--accent);
    border-left-color: var(--c);
    color: var(--accent);
    font-weight: 600;
  }
</style>

<script>
  import Autocomplete from '../../components/Autocomplete.svelte';
  import Sprite from '../../components/Sprite.svelte';
  import { t } from '../../lib/i18n.svelte.js';
  import { STATS, NATURES, natureLabel, iconUrl, itemIconUrl, TYPE_COLORS } from '../../lib/pokemon.js';

  let { mon, core, onclose } = $props();
  let p = $derived(core.species(mon.species));

  let speciesOptions = $derived(core.dex.map((d) => ({ value: d.id, label: d.name, icon: iconUrl(d), hint: '#' + d.id })));
  let itemOptions = $derived(core.items.map((i) => ({ value: i.id, label: i.name, icon: itemIconUrl(i) })));

  // Learnable moves of the species and its pre-evolutions (all moves if unknown species)
  let moveOptions = $derived.by(() => {
    const ids = new Set();
    let cur = p;
    let guard = 0;
    while (cur && guard++ < 5) {
      for (const [, id] of cur.lv) ids.add(id);
      for (const list of [cur.egm, cur.tutor, cur.tm, cur.other]) for (const id of list) ids.add(id);
      cur = cur.pre ? core.dexById.get(cur.pre) : null;
    }
    const list = ids.size ? [...ids].map((id) => core.movesById.get(id)).filter(Boolean) : core.moves;
    return list
      .map((m) => ({ value: m.id, label: m.name, hint: `${m.type} · ${m.cat[0]}${m.pow ? ' · ' + m.pow : ''}`, color: TYPE_COLORS[m.type] }))
      .sort((a, b) => a.label.localeCompare(b.label));
  });
  let evTotal = $derived(mon.evs.reduce((s, v) => s + (+v || 0), 0));
</script>

<div class="ed">
  <div class="row top">
    {#if p}<Sprite {p} shiny={mon.shiny} size={96} />{/if}
    <div class="grid">
      <label class="field"><span>Pokémon</span><Autocomplete options={speciesOptions} bind:value={mon.species} /></label>
      <label class="field"><span>{t('guide.nickname')}</span><input bind:value={mon.nickname} /></label>
      <label class="field"><span>{t('guide.option')}</span><input bind:value={mon.option} placeholder="Option A, Lead, Core…" /></label>
      <label class="field"><span>{t('guide.item')}</span><Autocomplete options={itemOptions} bind:value={mon.item} /></label>
      <label class="field">
        <span>{t('guide.ability')}</span>
        {#if p}
          <select bind:value={mon.ability}>
            <option value=""></option>
            {#each p.abilities.filter(Boolean) as a, i}<option value={a}>{a}{i === 2 ? ' (H)' : ''}</option>{/each}
            {#if mon.ability && !p.abilities.includes(mon.ability)}<option value={mon.ability}>{mon.ability}</option>{/if}
          </select>
        {:else}
          <input bind:value={mon.ability} />
        {/if}
      </label>
      <label class="field">
        <span>{t('guide.nature')}</span>
        <select bind:value={mon.nature}>
          <option value=""></option>
          {#each NATURES as n}<option value={n[0]}>{natureLabel(n)}</option>{/each}
        </select>
      </label>
      <label class="field"><span>{t('common.level')}</span><input type="number" min="1" max="100" bind:value={mon.level} /></label>
      <label class="field">
        <span>♂/♀</span>
        <select bind:value={mon.gender}>
          <option value="">—</option>
          <option value="M">♂</option>
          <option value="F">♀</option>
        </select>
      </label>
      <label class="chk"><input type="checkbox" bind:checked={mon.shiny} /> ✨ Shiny</label>
    </div>
  </div>

  <div class="spreads">
    <div>
      <div class="lbl">EVs <small class:over={evTotal > 510}>({evTotal}/510)</small></div>
      <div class="six">
        {#each STATS as s, i}<label><small>{s}</small><input type="number" min="0" max="252" step="4" bind:value={mon.evs[i]} /></label>{/each}
      </div>
    </div>
    <div>
      <div class="lbl">IVs</div>
      <div class="six">
        {#each STATS as s, i}<label><small>{s}</small><input type="number" min="0" max="31" bind:value={mon.ivs[i]} /></label>{/each}
      </div>
    </div>
  </div>

  <div class="lbl">{t('guide.moves')}</div>
  <div class="moves">
    {#each mon.moves as alts, k}
      <div class="slot">
        {#each alts as _, j}
          <div class="alt">
            {#if j}<span class="muted">/</span>{/if}
            <Autocomplete options={moveOptions} bind:value={alts[j]} />
            {#if alts.length > 1}<button class="icon ghost" onclick={() => alts.splice(j, 1)}>✕</button>{/if}
          </div>
        {/each}
        <div class="slotbtns">
          <button class="ghost small" onclick={() => alts.push('')}>+ alt</button>
          {#if mon.moves.length > 1}<button class="ghost small" onclick={() => mon.moves.splice(k, 1)}>✕</button>{/if}
        </div>
      </div>
    {/each}
    <button class="ghost" onclick={() => mon.moves.push([''])}>+ move</button>
  </div>

  <label class="field">
    <span>{t('guide.notes')} (Markdown, [[wikilinks]])</span>
    <textarea rows="4" bind:value={mon.notes}></textarea>
  </label>

  <div class="end"><button class="primary" onclick={onclose}>{t('common.done')}</button></div>
</div>

<style>
  .ed {
    background: var(--panel-2);
    border: 1px solid var(--accent);
    border-radius: 10px;
    padding: 0.8rem;
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .top {
    display: flex;
    gap: 0.8rem;
    align-items: flex-start;
  }
  .grid {
    flex: 1;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
    gap: 0.5rem;
  }
  .chk {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding-top: 1.2rem;
  }
  .spreads {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 1rem;
  }
  .lbl {
    font-size: 0.8rem;
    color: var(--muted);
    margin-bottom: 0.25rem;
  }
  .over {
    color: var(--bad);
  }
  .six {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.25rem;
  }
  .six label {
    display: flex;
    flex-direction: column;
    font-size: 0.75rem;
    color: var(--muted);
  }
  .six input {
    width: 100%;
    padding: 0.3rem;
  }
  .moves {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 0.5rem;
    align-items: start;
  }
  .slot {
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0.4rem;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .alt {
    display: flex;
    gap: 0.25rem;
    align-items: center;
  }
  .alt :global(.ac) {
    flex: 1;
  }
  .slotbtns {
    display: flex;
    justify-content: space-between;
  }
  .small {
    font-size: 0.75rem;
    padding: 0.15rem 0.4rem;
  }
  textarea {
    width: 100%;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
  }
  .end {
    display: flex;
    justify-content: flex-end;
  }
  @media (max-width: 700px) {
    .spreads {
      grid-template-columns: 1fr;
    }
    .top {
      flex-direction: column;
    }
  }
</style>

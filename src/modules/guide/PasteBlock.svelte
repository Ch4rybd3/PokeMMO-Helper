<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { TYPES, effectiveness } from '../../lib/pokemon.js';
  import { emptyMon, pasteToText } from '../../lib/showdown.js';
  import TypeBadge from '../../components/TypeBadge.svelte';
  import MonCard from './MonCard.svelte';
  import MonEditor from './MonEditor.svelte';

  let { block, editing, resolve, core } = $props();
  let open = $state(null); // uid of the mon being edited
  let copied = $state(false);

  function addMon() {
    const m = emptyMon();
    block.mons.push(m);
    open = m.uid;
  }
  function moveMon(i, d) {
    const j = i + d;
    if (j < 0 || j >= block.mons.length) return;
    const [m] = block.mons.splice(i, 1);
    block.mons.splice(j, 0, m);
  }
  async function copy() {
    await navigator.clipboard.writeText(pasteToText(block));
    copied = true;
    setTimeout(() => (copied = false), 1500);
  }

  let weak = $derived.by(() => {
    const species = block.mons.map((m) => core.species(m.species)).filter(Boolean);
    if (species.length < 2) return [];
    return TYPES.map((ty) => {
      const mult = species.map((p) => effectiveness(ty, p.types));
      return { ty, weak: mult.filter((x) => x > 1).length, resist: mult.filter((x) => x < 1).length };
    }).filter((x) => x.weak || x.resist);
  });
</script>

<div class="paste panel" id="paste-{block.id}">
  <div class="head">
    {#if editing}
      <input class="name" bind:value={block.name} placeholder={t('guide.pasteName')} />
    {:else}
      <h2>{block.name}</h2>
    {/if}
    <small class="muted">{block.mons.length} Pokémon</small>
    <button class="ghost" onclick={copy}>📋 {copied ? t('common.copied') : t('common.copy')}</button>
  </div>

  <div class="grid">
    {#each block.mons as mon, i (mon.uid)}
      {#if editing && open === mon.uid}
        <div class="full">
          <MonEditor {mon} {core} onclose={() => (open = null)} />
        </div>
      {:else}
        <div class="cell">
          <MonCard {mon} {core} {resolve} />
          {#if editing}
            <div class="mctrl">
              <button class="icon" onclick={() => (open = mon.uid)} title={t('common.edit')}>✎</button>
              <button class="icon" onclick={() => moveMon(i, -1)} disabled={i === 0}>←</button>
              <button class="icon" onclick={() => moveMon(i, 1)} disabled={i === block.mons.length - 1}>→</button>
              <button class="icon" onclick={() => block.mons.splice(i, 1)} title={t('common.delete')}>✕</button>
            </div>
          {/if}
        </div>
      {/if}
    {/each}
    {#if editing}
      <button class="addmon" onclick={addMon}>{t('guide.addMon')}</button>
    {/if}
  </div>

  {#if weak.length}
    <details class="weak">
      <summary class="muted">{t('guide.coverage')}</summary>
      <div class="weaklist">
        {#each weak as w}
          <span class="w">
            <TypeBadge type={w.ty} small />
            {#if w.weak}<b class="bad">{w.weak}↓</b>{/if}
            {#if w.resist}<b class="good">{w.resist}↑</b>{/if}
          </span>
        {/each}
      </div>
    </details>
  {/if}
</div>

<style>
  .head {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    margin-bottom: 0.75rem;
  }
  h2 {
    margin: 0;
  }
  .name {
    font-size: 1.1rem;
    font-weight: 700;
    flex: 1;
    max-width: 420px;
  }
  .head button {
    margin-left: auto;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 0.75rem;
  }
  .full {
    grid-column: 1 / -1;
  }
  .cell {
    position: relative;
  }
  .mctrl {
    position: absolute;
    top: 0.4rem;
    right: 0.4rem;
    display: flex;
    gap: 0.15rem;
  }
  .addmon {
    min-height: 120px;
    border-style: dashed;
    font-size: 1rem;
  }
  .weak {
    margin-top: 0.75rem;
  }
  .weak summary {
    cursor: pointer;
  }
  .weaklist {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.4rem;
  }
  .w {
    display: inline-flex;
    gap: 0.2rem;
    align-items: center;
    font-size: 0.8rem;
  }
  .bad {
    color: var(--bad);
  }
  .good {
    color: var(--good);
  }
</style>

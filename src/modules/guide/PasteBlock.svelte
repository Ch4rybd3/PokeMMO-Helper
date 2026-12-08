<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { emptyMon, pasteToText } from '../../lib/showdown.js';
  import MonCard from '../../components/team/MonCard.svelte';
  import MonEditor from '../../components/team/MonEditor.svelte';
  import CoverageTable from '../../components/team/CoverageTable.svelte';

  let { block, editing, resolve = () => null, core, coverage = true } = $props();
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

  {#if coverage && block.mons.filter((m) => core.species(m.species)).length >= 2}
    <details class="weak">
      <summary class="muted">{t('guide.coverage')}</summary>
      <CoverageTable mons={block.mons} {core} />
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
    margin-bottom: 0.5rem;
    cursor: pointer;
  }
</style>

<script>
  import { loadCore } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import { navigate } from '../../lib/router.svelte.js';
  import { uid, emptyMon, importPaste } from '../../lib/showdown.js';
  import PasteBlock from '../guide/PasteBlock.svelte';
  import CoverageTable from '../../components/team/CoverageTable.svelte';
  import { newGuide } from '../guide/store.svelte.js';
  import { iconUrl } from '../../lib/pokemon.js';

  const KEY = 'pmh.teams.v1';
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) && v.length ? v : [{ id: uid(), name: 'Team 1', mons: [emptyMon()] }];
    } catch {
      return [{ id: uid(), name: 'Team 1', mons: [emptyMon()] }];
    }
  }
  let teams = $state(load());
  let currentId = $state(teams[0].id);
  $effect(() => {
    const json = JSON.stringify(teams);
    try {
      localStorage.setItem(KEY, json);
    } catch {
      /* ignore */
    }
  });
  let team = $derived(teams.find((x) => x.id === currentId) || teams[0]);

  let core = $state(null);
  loadCore().then((c) => (core = c));

  let showImport = $state(false);
  let importText = $state('');
  let importError = $state('');

  function add() {
    const tm = { id: uid(), name: `Team ${teams.length + 1}`, mons: [emptyMon()] };
    teams.push(tm);
    currentId = tm.id;
  }
  function remove() {
    if (!confirm(t('team.confirmDelete'))) return;
    teams.splice(teams.indexOf(team), 1);
    if (!teams.length) teams.push({ id: uid(), name: 'Team 1', mons: [emptyMon()] });
    currentId = teams[0].id;
  }
  async function doImport() {
    importError = '';
    try {
      const { teams: parsed } = await importPaste(importText);
      if (!parsed.length) throw new Error('Nothing to import');
      for (const p of parsed) teams.push({ id: uid(), name: p.name || `Team ${teams.length + 1}`, mons: p.mons });
      currentId = teams[teams.length - 1].id;
      importText = '';
      showImport = false;
    } catch (e) {
      importError = e.message;
    }
  }
  function toGuide() {
    const g = newGuide(team.name);
    g.blocks = [
      { id: uid(), kind: 'text', md: `# ${team.name}\n\n` },
      { id: uid(), kind: 'paste', name: team.name, mons: structuredClone($state.snapshot(team.mons)) },
    ];
    navigate('/guide/edit', { id: g.id });
  }
</script>

<h1>🛡️ {t('team.name')}</h1>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else}
  <div class="tabs">
    {#each teams as tm (tm.id)}
      <button class="tab" class:on={tm.id === team.id} onclick={() => (currentId = tm.id)}>
        <span class="icons">
          {#each tm.mons.slice(0, 6) as m}
            {@const p = core.species(m.species)}
            {#if p}<img src={iconUrl(p, m.shiny)} alt="" />{/if}
          {/each}
        </span>
        {tm.name}
      </button>
    {/each}
    <button onclick={add}>+ {t('team.new')}</button>
    <button onclick={() => (showImport = !showImport)}>📥 {t('guide.importPaste')}</button>
  </div>

  {#if showImport}
    <div class="panel import">
      <p class="muted">{t('guide.importHelp')}</p>
      <textarea rows="8" bind:value={importText}></textarea>
      {#if importError}<p class="error">{importError}</p>{/if}
      <div class="row">
        <button class="primary" onclick={doImport} disabled={!importText.trim()}>{t('common.import')}</button>
        <button onclick={() => (showImport = false)}>{t('common.cancel')}</button>
      </div>
    </div>
  {/if}

  <div class="actions">
    <button onclick={toGuide}>📘 {t('team.toGuide')}</button>
    <button class="ghost" onclick={remove}>🗑 {t('common.delete')}</button>
  </div>

  {#key team.id}
    <PasteBlock block={team} editing={true} {core} coverage={false} />
  {/key}

  {#if team.mons.some((m) => core.species(m.species))}
    <h2>{t('guide.coverage')}</h2>
    <div class="panel"><CoverageTable mons={team.mons} {core} /></div>
  {/if}
{/if}

<style>
  h1 {
    margin: 0.5rem 0 1rem;
    font-size: 1.6rem;
  }
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-bottom: 0.75rem;
  }
  .tab {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .tab.on {
    border-color: var(--accent);
    background: var(--accent-soft);
  }
  .icons {
    display: flex;
  }
  .icons img {
    width: 28px;
    height: 28px;
    margin: -4px -3px;
    image-rendering: pixelated;
  }
  .actions {
    display: flex;
    gap: 0.5rem;
    justify-content: flex-end;
    margin-bottom: 0.5rem;
  }
  .import {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }
  .import textarea {
    font-family: ui-monospace, monospace;
  }
  .row {
    display: flex;
    gap: 0.5rem;
  }
</style>

<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href, navigate } from '../../lib/router.svelte.js';
  import { guides, removeGuide, encodeGuide, downloadJson } from './store.svelte.js';
  import { guideToText, importPaste, uid } from '../../lib/showdown.js';
  import GuideDoc from './GuideDoc.svelte';
  import { canWrite } from '../../lib/auth.svelte.js';
  import { saveToServer, setPublished } from './server.svelte.js';

  let { core, id } = $props();
  let guide = $derived(guides.find((g) => g.id === id));
  let editing = $state(true);
  let showImport = $state(false);
  let importText = $state('');
  let importError = $state('');
  let toast = $state('');

  // bump "updated" on any change (skip the first run)
  let first = true;
  $effect(() => {
    if (!guide) return;
    JSON.stringify(guide.blocks);
    guide.title;
    if (first) {
      first = false;
      return;
    }
    guide.updated = Date.now();
  });

  function flash(msg) {
    toast = msg;
    setTimeout(() => (toast = ''), 2000);
  }
  async function share() {
    const url = `${location.origin}${location.pathname}${href('/guide/view', { d: encodeGuide(guide) })}`;
    try {
      await navigator.clipboard.writeText(url);
      flash(t('guide.linkCopied'));
    } catch {
      prompt(t('common.share'), url);
    }
  }
  async function copyText() {
    await navigator.clipboard.writeText(guideToText(guide));
    flash(t('common.copied'));
  }
  async function doImport() {
    importError = '';
    try {
      const { teams, notes } = await importPaste(importText);
      if (!teams.length) throw new Error('Nothing to import');
      if (notes) guide.blocks.push({ id: uid(), kind: 'text', md: notes });
      for (const tm of teams) guide.blocks.push({ id: uid(), kind: 'paste', name: tm.name || `Team ${guide.blocks.filter((b) => b.kind === 'paste').length + 1}`, mons: tm.mons });
      importText = '';
      showImport = false;
    } catch (e) {
      importError = e.message;
    }
  }
  let busy = $state(false);
  // legacy drafts (GitHub era)
  $effect(() => {
    if (guide?.publishedId) delete guide.publishedId;
  });
  let dirty = $derived(!!guide?.serverId && guide.updated > (guide.syncedAt || 0) + 1000);
  async function run(fn, okMsg) {
    busy = true;
    try {
      await fn();
      flash(okMsg);
    } catch (e) {
      alert(e.message);
    }
    busy = false;
  }
  const save = () => run(() => saveToServer(guide, !!guide.serverPublished), t('guide.savedOk'));
  const publish = () => run(() => saveToServer(guide, true), t('guide.publishedOk'));
  const saveDraft = () => run(() => saveToServer(guide, false), t('guide.savedOk'));
  function unpublish() {
    if (!confirm(t('guide.confirmUnpublish'))) return;
    run(async () => {
      await setPublished(guide.serverId, false);
      guide.serverPublished = false;
    }, t('guide.unpublishedOk'));
  }
  function del() {
    if (!confirm(t('guide.confirmDelete'))) return;
    removeGuide(guide.id);
    navigate('/guide');
  }
</script>

{#if !guide}
  <p class="error">Guide not found. <a href={href('/guide')}>← {t('guide.my')}</a></p>
{:else}
  <div class="bar panel">
    <a href={href('/guide')} class="back">←</a>
    {#if editing}
      <input class="title" bind:value={guide.title} placeholder={t('guide.untitled')} />
    {:else}
      <h1>{guide.title || t('guide.untitled')}</h1>
    {/if}
    <div class="seg">
      <button class:on={!editing} onclick={() => (editing = false)}>👁 {t('guide.view')}</button>
      <button class:on={editing} onclick={() => (editing = true)}>✎ {t('guide.editMode')}</button>
    </div>
    <button onclick={() => (showImport = !showImport)}>📥 {t('guide.importPaste')}</button>
    {#if canWrite()}
      {#if !guide.serverId}
        <button class="primary" onclick={publish} disabled={busy}>🌐 {t('guide.publish')}</button>
        <button onclick={saveDraft} disabled={busy} title={t('guide.saveDraftHelp')}>🔒 {t('guide.saveDraft')}</button>
      {:else}
        <button class="primary" onclick={save} disabled={busy || !dirty}>☁ {dirty ? t('guide.update') : t('guide.upToDate')}</button>
        {#if guide.serverPublished}
          <button onclick={unpublish} disabled={busy}>{t('guide.unpublish')}</button>
        {:else}
          <button onclick={publish} disabled={busy}>🌐 {t('guide.publish')}</button>
        {/if}
        <a class="btnlink" href={href('/guide/p', { id: guide.serverId })} title={t('guide.viewOnline')}>↗</a>
      {/if}
    {/if}
    <button onclick={share}>🔗 {t('common.share')}</button>
    <button onclick={copyText}>📋 {t('guide.exportText')}</button>
    <button onclick={() => downloadJson(guide)}>💾 {t('guide.exportJson')}</button>
    <button class="ghost" onclick={del} title={t('common.delete')}>🗑</button>
  </div>

  {#if showImport}
    <div class="panel import">
      <p class="muted">{t('guide.importHelp')}</p>
      <textarea rows="10" bind:value={importText} placeholder="https://pokepast.es/…  or  Garchomp @ Choice Scarf …"></textarea>
      {#if importError}<p class="error">{importError}</p>{/if}
      <div class="row">
        <button class="primary" onclick={doImport} disabled={!importText.trim()}>{t('common.import')}</button>
        <button onclick={() => (showImport = false)}>{t('common.cancel')}</button>
      </div>
    </div>
  {/if}

  {#if editing}<p class="muted small">{t('guide.wikiHelp')}</p>{/if}

  <GuideDoc {core} {guide} {editing} />
{/if}

{#if toast}<div class="toast">{toast}</div>{/if}

<style>
  .bar {
    display: flex;
    gap: 0.5rem;
    align-items: center;
    flex-wrap: wrap;
    padding: 0.6rem 0.8rem;
    margin-bottom: 0.75rem;
    position: sticky;
    top: 58px;
    z-index: 30;
  }
  .btnlink {
    text-decoration: none;
    padding: 0.3rem 0.5rem;
  }
  .back {
    text-decoration: none;
    font-size: 1.3rem;
    padding: 0 0.3rem;
  }
  .title {
    flex: 1;
    min-width: 200px;
    font-size: 1.2rem;
    font-weight: 700;
  }
  h1 {
    flex: 1;
    margin: 0;
    font-size: 1.4rem;
  }
  .import {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 1rem;
  }
  .import textarea {
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
  }
  .row {
    display: flex;
    gap: 0.5rem;
  }
  .small {
    font-size: 0.8rem;
  }
  .toast {
    position: fixed;
    bottom: 1.5rem;
    left: 50%;
    transform: translateX(-50%);
    background: var(--accent);
    color: #1b1400;
    padding: 0.5rem 1rem;
    border-radius: 8px;
    font-weight: 600;
    z-index: 100;
  }
  @media (max-width: 700px) {
    .bar {
      position: static;
    }
  }
</style>

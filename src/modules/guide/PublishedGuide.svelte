<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href, navigate } from '../../lib/router.svelte.js';
  import { auth } from '../../lib/auth.svelte.js';
  import UserBadge from '../../components/UserBadge.svelte';
  import { guides, addGuide } from './store.svelte.js';
  import { getGuide, setPublished, deleteFromServer } from './server.svelte.js';
  import GuideDoc from './GuideDoc.svelte';

  let { core, id } = $props();
  let guide = $state(undefined);
  $effect(() => {
    auth.user;
    getGuide(id)
      .then((g) => (guide = g))
      .catch(() => (guide = null));
  });

  function edit() {
    let draft = guides.find((g) => g.serverId === id);
    // local copy untouched since the last sync but older than the server: refresh it
    if (draft && draft.syncedAt && draft.updated <= draft.syncedAt + 1000 && guide.updated > draft.syncedAt) {
      draft.title = guide.title;
      draft.blocks = $state.snapshot(guide.blocks);
      draft.syncedAt = Date.now();
      draft.updated = draft.syncedAt;
    }
    if (!draft) {
      draft = addGuide(guide);
      draft.serverId = id;
      draft.syncedAt = Date.now();
    }
    draft.serverPublished = guide.published;
    navigate('/guide/edit', { id: draft.id });
  }
  async function togglePublish() {
    await setPublished(id, !guide.published);
    guide.published = !guide.published;
  }
  async function del() {
    if (!confirm(t('guide.confirmServerDelete'))) return;
    await deleteFromServer(id);
    for (const g of guides) if (g.serverId === id) g.serverId = null;
    navigate('/guide');
  }
</script>

{#if guide === undefined}
  <p class="muted">{t('common.loading')}</p>
{:else if !guide}
  <p class="error">{t('guide.notFound')} <a href={href('/guide')}>← {t('guide.published')}</a></p>
{:else}
  <div class="bar panel">
    <a href={href('/guide')} class="back">←</a>
    <h1>{guide.title}</h1>
    <span class="muted small">
      {#if guide.author}{t('guide.by')} <UserBadge login={guide.author.login} role={guide.author.role} small /> ·{/if}
      {new Date(guide.updated).toLocaleDateString()}
      {#if !guide.published}· 🔒 {t('guide.private')}{/if}
    </span>
    {#if guide.canEdit}
      <button class="primary" onclick={edit}>✎ {t('common.edit')}</button>
      <button onclick={togglePublish}>{guide.published ? t('guide.unpublish') : '🌐 ' + t('guide.publish')}</button>
      <button class="ghost" onclick={del} title={t('common.delete')}>🗑</button>
    {/if}
  </div>
  <GuideDoc {core} {guide} editing={false} />
{/if}

<style>
  .bar {
    display: flex;
    gap: 0.75rem;
    align-items: center;
    flex-wrap: wrap;
    padding: 0.6rem 0.9rem;
    margin-bottom: 1rem;
  }
  .back {
    text-decoration: none;
    font-size: 1.3rem;
  }
  h1 {
    margin: 0;
    font-size: 1.4rem;
    flex: 1;
  }
  .small {
    font-size: 0.85rem;
    display: inline-flex;
    gap: 0.3rem;
    align-items: center;
  }
</style>

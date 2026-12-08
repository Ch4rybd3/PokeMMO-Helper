<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href, navigate } from '../../lib/router.svelte.js';
  import { isOwner } from '../../lib/auth.svelte.js';
  import UserBadge from '../../components/UserBadge.svelte';
  import { guides, addGuide } from './store.svelte.js';
  import { loadPublished } from './published.svelte.js';
  import GuideDoc from './GuideDoc.svelte';

  let { core, id } = $props();
  let guide = $state(undefined);
  $effect(() => {
    loadPublished(id).then((g) => (guide = g));
  });

  function edit() {
    let draft = guides.find((g) => g.publishedId === id);
    if (!draft) {
      draft = addGuide(guide);
      draft.publishedId = id;
    }
    navigate('/guide/edit', { id: draft.id });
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
    <span class="muted small">{t('guide.by')} <UserBadge login={guide.author} small /> · {new Date(guide.updated).toLocaleDateString()}</span>
    {#if isOwner()}<button class="primary" onclick={edit}>✎ {t('common.edit')}</button>{/if}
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

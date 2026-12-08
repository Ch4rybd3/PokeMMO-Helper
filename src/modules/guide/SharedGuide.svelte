<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { navigate } from '../../lib/router.svelte.js';
  import { decodeGuide, addGuide } from './store.svelte.js';
  import GuideDoc from './GuideDoc.svelte';

  let { core, data } = $props();
  let guide = $derived(data ? decodeGuide(data) : null);
  function save() {
    const g = addGuide(guide);
    navigate('/guide/edit', { id: g.id });
  }
</script>

{#if !guide}
  <p class="error">Invalid or empty shared guide link.</p>
{:else}
  <div class="bar panel">
    <span class="muted">{t('guide.shared')}</span>
    <button class="primary" onclick={save}>{t('guide.saveCopy')}</button>
  </div>
  <GuideDoc {core} {guide} editing={false} />
{/if}

<style>
  .bar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.6rem 1rem;
    margin-bottom: 1rem;
  }
</style>

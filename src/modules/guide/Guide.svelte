<script>
  import { route } from '../../lib/router.svelte.js';
  import { loadCore } from '../../lib/data.js';
  import { t } from '../../lib/i18n.svelte.js';
  import GuideList from './GuideList.svelte';
  import GuideEditor from './GuideEditor.svelte';
  import SharedGuide from './SharedGuide.svelte';
  import PublishedGuide from './PublishedGuide.svelte';

  let core = $state(null);
  loadCore().then((c) => (core = c));
</script>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else if route.path === '/guide/edit'}
  {#key route.query.id}
    <GuideEditor {core} id={route.query.id} />
  {/key}
{:else if route.path === '/guide/p'}
  {#key route.query.id}
    <PublishedGuide {core} id={route.query.id} />
  {/key}
{:else if route.path === '/guide/view'}
  <SharedGuide {core} data={route.query.d} />
{:else}
  <GuideList {core} />
{/if}

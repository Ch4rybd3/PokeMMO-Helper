<script>
  import { loadCore } from '../../lib/data.js';
  import { route } from '../../lib/router.svelte.js';
  import { t } from '../../lib/i18n.svelte.js';
  import DexList from './DexList.svelte';
  import DexEntry from './DexEntry.svelte';

  let core = $state(null);
  loadCore().then((c) => (core = c));
</script>

{#if !core}
  <p class="muted">{t('common.loading')}</p>
{:else if route.query.id}
  {#key route.query.id}
    <DexEntry {core} id={+route.query.id} />
  {/key}
{:else}
  <DexList {core} />
{/if}

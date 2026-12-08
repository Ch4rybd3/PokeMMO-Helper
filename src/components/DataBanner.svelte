<script>
  // Thin banner with the data version; highlights a new dump until dismissed.
  import { loadCore, loadJson } from '../lib/data.js';
  import { t } from '../lib/i18n.svelte.js';
  import { href } from '../lib/router.svelte.js';

  const KEY = 'pmh.seenDump';
  let meta = $state(null);
  let changes = $state(0);
  let seen = $state('');
  try {
    seen = localStorage.getItem(KEY) || '';
  } catch {
    /* ignore */
  }
  loadCore().then((c) => (meta = c.meta));
  loadJson('changelog.json')
    .then((log) => {
      const e = log[0];
      if (e) changes = e.added.length + e.removed.length + (e.speciesChanges?.length || 0) + (e.moveChanges?.length || 0) + e.newSpecies.length;
    })
    .catch(() => {});
  let fresh = $derived(meta && seen !== meta.hash && changes > 0);
  function dismiss() {
    seen = meta.hash;
    try {
      localStorage.setItem(KEY, meta.hash);
    } catch {
      /* ignore */
    }
  }
</script>

{#if meta}
  <div class="banner" class:fresh>
    <span>📦 {t('banner.data')} <b>{new Date(meta.importedAt).toLocaleDateString()}</b> · <code>{meta.hash}</code></span>
    {#if fresh}
      <a href={href('/changelog')} onclick={dismiss}>✨ {t('banner.new', { n: changes })}</a>
      <button class="ghost icon" onclick={dismiss} aria-label="dismiss">✕</button>
    {:else}
      <a href={href('/changelog')}>{t('log.name')}</a>
    {/if}
  </div>
{/if}

<style>
  .banner {
    display: flex;
    gap: 0.8rem;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    padding: 0.2rem 1rem;
    font-size: 0.78rem;
    color: var(--muted);
    border-bottom: 1px solid var(--border);
    background: var(--panel);
  }
  .banner.fresh {
    background: var(--accent-soft);
    color: var(--text);
  }
  a {
    text-decoration: none;
    font-weight: 600;
  }
  button {
    padding: 0 0.3rem;
    font-size: 0.75rem;
  }
  code {
    font-size: 0.75rem;
  }
</style>

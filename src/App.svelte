<script>
  import { route, href } from './lib/router.svelte.js';
  import { t } from './lib/i18n.svelte.js';
  import { modules, findModule } from './modules/registry.js';
  import { loadCore } from './lib/data.js';
  import Clock from './components/Clock.svelte';
  import Settings from './components/Settings.svelte';
  import Home from './components/Home.svelte';

  let showSettings = $state(false);
  let current = $derived(findModule(route.path));
  let meta = $state(null);
  loadCore().then((c) => (meta = c.meta));
</script>

<header class="top">
  <a class="brand" href={href('/')}>
    <img src="./sprites/icons-shiny/25.png" alt="" />
    <span>PokeMMO <b>Helper</b></span>
  </a>
  <nav>
    {#each modules as m (m.id)}
      <a href={href(m.path)} class:active={current?.id === m.id}><span aria-hidden="true">{m.icon}</span> {t(m.nameKey)}</a>
    {/each}
  </nav>
  <div class="right">
    <Clock />
    <button class="icon" title={t('nav.settings')} aria-label={t('nav.settings')} onclick={() => (showSettings = !showSettings)}>⚙</button>
  </div>
</header>

{#if showSettings}
  <Settings onclose={() => (showSettings = false)} />
{/if}

<main>
  {#if current}
    {#key current.id}
      {#await current.load()}
        <p class="muted">{t('common.loading')}</p>
      {:then mod}
        <mod.default />
      {:catch err}
        <p class="error">{err.message}</p>
      {/await}
    {/key}
  {:else}
    <Home />
  {/if}
</main>

<footer>
  <span class="by">{t('footer.by')} <b>Ch4rybd3</b></span>
  <span class="muted">
    {#if meta}{t('footer.data')}: dump {new Date(meta.importedAt).toLocaleDateString()} · {meta.hash}{/if}
  </span>
  <span class="muted small">{t('footer.disclaimer')}</span>
</footer>

<style>
  .top {
    position: sticky;
    top: 0;
    z-index: 40;
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 1rem;
    background: color-mix(in srgb, var(--bg) 85%, transparent);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--border);
    flex-wrap: wrap;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--text);
    text-decoration: none;
    font-size: 1.1rem;
  }
  .brand img {
    width: 36px;
    height: 36px;
    image-rendering: pixelated;
  }
  .brand b {
    color: var(--accent);
  }
  nav {
    display: flex;
    gap: 0.25rem;
    flex-wrap: wrap;
  }
  nav a {
    padding: 0.4rem 0.7rem;
    border-radius: 8px;
    color: var(--text);
    text-decoration: none;
    font-weight: 500;
  }
  nav a:hover {
    background: var(--panel);
  }
  nav a.active {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .right {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  main {
    max-width: 1400px;
    margin: 0 auto;
    padding: 1rem;
    min-height: calc(100vh - 140px);
  }
  footer {
    display: flex;
    gap: 1rem;
    flex-wrap: wrap;
    align-items: center;
    padding: 0.75rem 1rem;
    border-top: 1px solid var(--border);
    font-size: 0.85rem;
  }
  .by b {
    color: var(--accent);
  }
  .small {
    margin-left: auto;
    font-size: 0.75rem;
  }
  @media (max-width: 700px) {
    .top {
      gap: 0.5rem;
    }
    nav {
      order: 3;
      width: 100%;
    }
  }
</style>

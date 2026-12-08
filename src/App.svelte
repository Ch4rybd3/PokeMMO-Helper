<script>
  import { route, href } from './lib/router.svelte.js';
  import { t } from './lib/i18n.svelte.js';
  import { modules, findModule } from './modules/registry.js';
  import { loadCore } from './lib/data.js';
  import Clock from './components/Clock.svelte';
  import Settings from './components/Settings.svelte';
  import Home from './components/Home.svelte';
  import GlobalSearch from './components/GlobalSearch.svelte';
  import DataBanner from './components/DataBanner.svelte';
  import LoginDialog from './components/LoginDialog.svelte';
  import UserBadge from './components/UserBadge.svelte';
  import { settings } from './lib/settings.svelte.js';
  import { auth, logout } from './lib/auth.svelte.js';

  let showSettings = $state(false);
  let showSearch = $state(false);
  let showLogin = $state(false);
  let showUser = $state(false);
  let navModules = $derived(modules.filter((m) => m.nav !== false));

  function onkey(e) {
    const tag = e.target?.tagName;
    const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      showSearch = !showSearch;
    } else if (e.key === '/' && !typing && !showSearch) {
      e.preventDefault();
      showSearch = true;
    }
  }
  let current = $derived(findModule(route.path));
  let meta = $state(null);
  loadCore().then((c) => (meta = c.meta));
</script>

<svelte:window onkeydown={onkey} />

<header class="top">
  <a class="brand" href={href('/')}>
    <img src="./sprites/icons-shiny/25.png" alt="" />
    <span>PokeMMO <b>Helper</b></span>
  </a>
  <nav>
    {#each navModules as m (m.id)}
      <a href={href(m.path)} class:active={current?.id === m.id}><span aria-hidden="true">{m.icon}</span> {t(m.nameKey)}</a>
    {/each}
  </nav>
  <div class="right">
    <button class="search" onclick={() => (showSearch = true)} title="Ctrl+K">🔍 <span>{t('search.title')}</span> <kbd>Ctrl K</kbd></button>
    <a href={href('/calendar')} class="clocklink"><Clock /></a>
    <button class="icon" title={t('settings.theme')} aria-label={t('settings.theme')} onclick={() => (settings.theme = settings.theme === 'dark' ? 'light' : 'dark')}>{settings.theme === 'dark' ? '☀️' : '🌙'}</button>
    {#if auth.user}
      <div class="user">
        <button class="ghost" onclick={() => (showUser = !showUser)}><UserBadge login={auth.user.login} role={auth.user.role} small /></button>
        {#if showUser}
          <div class="menu panel">
            <a class="ghost item" href={href('/admin')} onclick={() => (showUser = false)}>👤 {t('admin.name')}</a>
            <button class="ghost item" onclick={() => { logout(); showUser = false; }}>{t('auth.logout')}</button>
          </div>
        {/if}
      </div>
    {:else if auth.ready && !auth.offline}
      <button class="ghost login" onclick={() => (showLogin = true)}>🔑 <span>{t('auth.login')}</span></button>
    {/if}
    <button class="icon" title={t('nav.settings')} aria-label={t('nav.settings')} onclick={() => (showSettings = !showSettings)}>⚙</button>
  </div>
</header>
<DataBanner />

{#if showSearch}
  <GlobalSearch onclose={() => (showSearch = false)} />
{/if}
{#if showLogin}
  <LoginDialog onclose={() => (showLogin = false)} />
{/if}

{#if showSettings}
  <Settings
    onclose={() => (showSettings = false)}
    onlogin={() => {
      showSettings = false;
      showLogin = true;
    }}
  />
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
  <span class="by">{t('footer.by')} <UserBadge login="Ch4rybd3" role="owner" small /></span>
  <span class="muted">
    {#if meta}{t('footer.data')}: dump {new Date(meta.importedAt).toLocaleDateString()} · {meta.hash}{/if}
  </span>
  <span class="muted small">{t('footer.disclaimer')}</span>
</footer>

<style>
  .top {
    position: sticky;
    row-gap: 0.4rem;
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
    padding: 0.35rem 0.55rem;
    font-size: 0.92rem;
    white-space: nowrap;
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
  .by {
    display: inline-flex;
    gap: 0.35rem;
    align-items: center;
  }
  .search {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--muted);
    font-size: 0.85rem;
  }
  kbd {
    font-size: 0.68rem;
    padding: 0.05rem 0.3rem;
    border: 1px solid var(--border);
    border-radius: 4px;
    font-family: inherit;
  }
  .clocklink {
    text-decoration: none;
    color: inherit;
  }
  .user {
    position: relative;
  }
  .user > button {
    padding: 0.2rem 0.4rem;
  }
  .menu .item {
    display: block;
    width: 100%;
    text-align: left;
    white-space: nowrap;
    padding: 0.4rem 0.6rem;
    color: var(--text);
    text-decoration: none;
  }
  .menu {
    display: flex;
    flex-direction: column;
    position: absolute;
    right: 0;
    top: calc(100% + 4px);
    padding: 0.3rem;
    z-index: 50;
    box-shadow: var(--shadow);
  }
  @media (max-width: 1250px) {
    .login span,
    .search span,
    .search kbd {
      display: none;
    }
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

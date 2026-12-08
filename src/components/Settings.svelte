<script>
  import { settings } from '../lib/settings.svelte.js';
  import { t, LANGS } from '../lib/i18n.svelte.js';
  import { auth, logout } from '../lib/auth.svelte.js';
  import { href } from '../lib/router.svelte.js';
  import UserBadge from './UserBadge.svelte';
  let { onclose, onlogin } = $props();
</script>

<div class="backdrop" onclick={onclose} role="presentation"></div>
<aside class="panel settings" aria-label={t('settings.title')}>
  <div class="head">
    <h2>{t('settings.title')}</h2>
    <button class="icon" onclick={onclose} aria-label="close">✕</button>
  </div>
  <label>
    {t('settings.lang')}
    <select bind:value={settings.lang}>
      {#each LANGS as [code, name]}<option value={code}>{name}</option>{/each}
    </select>
  </label>
  <label>
    {t('settings.theme')}
    <select bind:value={settings.theme}>
      <option value="dark">{t('settings.dark')}</option>
      <option value="light">{t('settings.light')}</option>
    </select>
  </label>
  <label class="row"><input type="checkbox" bind:checked={settings.animated} /> {t('settings.animated')}</label>
  <label class="row"><input type="checkbox" bind:checked={settings.shiny} /> {t('settings.shiny')}</label>
  <label>
    {t('settings.clockOffset')}
    <input type="number" step="15" bind:value={settings.clockOffset} />
    <small class="muted">{t('settings.clockHelp')}</small>
  </label>
  <div class="account">
    <h3>{t('auth.account')}</h3>
    {#if auth.user}
      <UserBadge login={auth.user.login} role={auth.user.role} />
      <div class="btns">
        <a class="btn" href={href('/admin')} onclick={onclose}>👤 {t('admin.name')}</a>
        <button onclick={logout}>{t('auth.logout')}</button>
      </div>
    {:else}
      <p class="muted small">{t('auth.noAccounts')}</p>
      {#if auth.offline}
        <p class="muted small">{t('auth.offline')}</p>
      {:else}
        <button onclick={onlogin}>🔑 {t('auth.login')}</button>
      {/if}
    {/if}
  </div>
</aside>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgb(0 0 0 / 0.35);
  }
  .settings {
    position: fixed;
    z-index: 61;
    top: 0;
    right: 0;
    bottom: 0;
    width: min(360px, 100vw);
    border-radius: 0;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    overflow: auto;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  h2 {
    margin: 0;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .account {
    border-top: 1px solid var(--border);
    padding-top: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    align-items: flex-start;
  }
  .account h3 {
    margin: 0;
  }
  .small {
    font-size: 0.82rem;
    margin: 0;
  }
  .btns {
    display: flex;
    gap: 0.5rem;
  }
  .btn {
    padding: 0.4rem 0.7rem;
    border: 1px solid var(--border);
    border-radius: 8px;
    text-decoration: none;
    color: var(--text);
  }
  label.row {
    flex-direction: row;
    align-items: center;
  }
</style>

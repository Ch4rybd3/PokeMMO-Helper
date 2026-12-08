<script>
  import { login } from '../lib/auth.svelte.js';
  import { t } from '../lib/i18n.svelte.js';
  let { onclose } = $props();
  let name = $state('');
  let password = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await login(name.trim(), password);
      onclose();
    } catch (err) {
      error = err.status === 401 ? t('auth.wrong') : err.message;
    }
    busy = false;
  }
</script>

<div class="backdrop" onclick={onclose} role="presentation"></div>
<form class="panel dlg" onsubmit={submit}>
  <h2>{t('auth.title')}</h2>
  <p class="muted small">{t('auth.help')}</p>
  <label class="field">
    <span>{t('auth.loginName')}</span>
    <!-- svelte-ignore a11y_autofocus -->
    <input bind:value={name} autocomplete="username" autofocus />
  </label>
  <label class="field">
    <span>{t('auth.password')}</span>
    <input type="password" bind:value={password} autocomplete="current-password" />
  </label>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="row">
    <button class="primary" disabled={!name.trim() || !password || busy}>{busy ? '…' : t('auth.login')}</button>
    <button type="button" onclick={onclose}>{t('common.cancel')}</button>
  </div>
</form>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 80;
    background: rgb(0 0 0 / 0.5);
  }
  .dlg {
    position: fixed;
    z-index: 81;
    top: 12vh;
    left: 50%;
    transform: translateX(-50%);
    width: min(400px, calc(100vw - 2rem));
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    box-shadow: var(--shadow);
  }
  h2,
  p {
    margin: 0;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .small {
    font-size: 0.82rem;
  }
  .row {
    display: flex;
    gap: 0.5rem;
  }
</style>

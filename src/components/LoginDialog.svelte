<script>
  import { login } from '../lib/auth.svelte.js';
  import { t } from '../lib/i18n.svelte.js';
  import { CONFIG } from '../config.js';
  let { onclose } = $props();
  let token = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    busy = true;
    error = '';
    try {
      await login(token);
      onclose();
    } catch (err) {
      error = err.message;
    }
    busy = false;
  }
</script>

<div class="backdrop" onclick={onclose} role="presentation"></div>
<form class="panel dlg" onsubmit={submit}>
  <h2>{t('auth.title')}</h2>
  <p class="muted">{t('auth.help')}</p>
  <ol class="muted small">
    <li>
      <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">github.com → Fine-grained token</a>
    </li>
    <li>{t('auth.step2', { repo: CONFIG.repo })}</li>
    <li>{t('auth.step3')}</li>
  </ol>
  <input type="password" bind:value={token} placeholder="github_pat_…" autocomplete="off" />
  <p class="muted small">{t('auth.storage')}</p>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="row">
    <button class="primary" disabled={!token.trim() || busy}>{busy ? '…' : t('auth.login')}</button>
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
    width: min(480px, calc(100vw - 2rem));
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    box-shadow: var(--shadow);
  }
  h2 {
    margin: 0;
  }
  p {
    margin: 0;
  }
  ol {
    margin: 0;
    padding-left: 1.2rem;
  }
  .small {
    font-size: 0.82rem;
  }
  .row {
    display: flex;
    gap: 0.5rem;
  }
</style>

<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { auth, changePassword } from '../../lib/auth.svelte.js';

  let current = $state('');
  let next = $state('');
  let again = $state('');
  let msg = $state('');
  let error = $state('');
  let busy = $state(false);

  async function submit(e) {
    e.preventDefault();
    msg = error = '';
    if (next !== again) return (error = t('admin.pwMismatch'));
    busy = true;
    try {
      await changePassword(current, next);
      msg = t('admin.pwChanged');
      current = next = again = '';
    } catch (err) {
      error = err.message;
    }
    busy = false;
  }
  const ROLE_HELP = { owner: 'admin.roleOwner', editor: 'admin.roleEditor', user: 'admin.roleUser' };
</script>

<div class="grid">
  <section class="panel">
    <h2>{t('admin.account')}</h2>
    <p><b>{auth.user.login}</b> — {t(ROLE_HELP[auth.user.role])}</p>
  </section>
  <form class="panel" onsubmit={submit}>
    <h2>{t('admin.changePw')}</h2>
    <input type="text" autocomplete="username" value={auth.user.login} hidden />
    <label class="field"><span>{t('admin.pwCurrent')}</span><input type="password" bind:value={current} autocomplete="current-password" /></label>
    <label class="field"><span>{t('admin.pwNew')}</span><input type="password" bind:value={next} autocomplete="new-password" minlength="10" /></label>
    <label class="field"><span>{t('admin.pwAgain')}</span><input type="password" bind:value={again} autocomplete="new-password" /></label>
    <p class="muted small">{t('admin.pwHelp')}</p>
    {#if error}<p class="error">{error}</p>{/if}
    {#if msg}<p class="good">{msg}</p>{/if}
    <button class="primary" disabled={busy || !current || next.length < 10}>{t('common.save')}</button>
  </form>
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 1rem;
    align-items: start;
  }
  form {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    align-items: flex-start;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    width: 100%;
  }
  h2 {
    margin: 0 0 0.5rem;
    font-size: 1.15rem;
  }
  p {
    margin: 0;
  }
  .small {
    font-size: 0.82rem;
  }
  .good {
    color: var(--good);
  }
</style>

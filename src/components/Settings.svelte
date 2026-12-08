<script>
  import { settings } from '../lib/settings.svelte.js';
  import { t, LANGS } from '../lib/i18n.svelte.js';
  let { onclose } = $props();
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
  label.row {
    flex-direction: row;
    align-items: center;
  }
</style>

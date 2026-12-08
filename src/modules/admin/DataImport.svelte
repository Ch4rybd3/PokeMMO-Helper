<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { api } from '../../lib/api.js';
  import { href } from '../../lib/router.svelte.js';

  let meta = $state(null);
  let job = $state(null);
  let file = $state(null);
  let progress = $state(null); // 0..1 while uploading
  let error = $state('');
  let timer;

  const loadMeta = () =>
    fetch('data/meta.json', { cache: 'no-cache' })
      .then((r) => r.json())
      .then((m) => (meta = m))
      .catch(() => {});
  loadMeta();

  async function poll() {
    try {
      job = await api('admin/import');
    } catch (e) {
      error = e.message;
      return;
    }
    clearTimeout(timer);
    if (job.running) timer = setTimeout(poll, 1000);
    else if (job.finished) loadMeta();
  }
  poll();
  $effect(() => () => clearTimeout(timer));

  function upload() {
    if (!file) return;
    error = '';
    progress = 0;
    // XHR for upload progress (fetch has none)
    const xhr = new XMLHttpRequest();
    xhr.open('POST', 'api/admin/import');
    xhr.setRequestHeader('content-type', 'application/zip');
    xhr.upload.onprogress = (e) => e.lengthComputable && (progress = e.loaded / e.total);
    xhr.onload = () => {
      progress = null;
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status >= 400) error = data?.error || `HTTP ${xhr.status}`;
      else {
        job = data;
        file = null;
        poll();
      }
    };
    xhr.onerror = () => {
      progress = null;
      error = 'Upload failed';
    };
    xhr.send(file);
  }
  const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
</script>

<div class="grid">
  <section class="panel">
    <h2>{t('admin.currentData')}</h2>
    {#if meta}
      <dl>
        <dt>{t('admin.importedAt')}</dt><dd>{new Date(meta.importedAt).toLocaleString()}</dd>
        <dt>Hash</dt><dd><code>{meta.hash}</code></dd>
        <dt>Pokémon</dt><dd>{meta.counts.species}</dd>
        <dt>{t('admin.moves')}</dt><dd>{meta.counts.moves}</dd>
        <dt>{t('admin.items')}</dt><dd>{meta.counts.items}</dd>
        <dt>{t('admin.encounters')}</dt><dd>{meta.counts.encounters}</dd>
        <dt>{t('admin.regions')}</dt><dd>{meta.regions.map((r) => r.name).join(', ')}</dd>
      </dl>
      <a href={href('/changelog')}>{t('log.name')} →</a>
    {/if}
  </section>

  <section class="panel up">
    <h2>{t('admin.importTitle')}</h2>
    <p class="muted small">{t('admin.importHelp')}</p>
    <label class="drop" class:has={file}>
      <input type="file" accept=".zip,application/zip" onchange={(e) => (file = e.currentTarget.files?.[0] || null)} disabled={progress !== null || job?.running} />
      {#if file}📦 {file.name} · {mb(file.size)}{:else}📂 {t('admin.pickZip')}{/if}
    </label>
    {#if progress !== null}
      <div class="bar"><span style:width="{progress * 100}%"></span></div>
      <small class="muted">{t('admin.uploading')} {Math.round(progress * 100)}%</small>
    {/if}
    <button class="primary" onclick={upload} disabled={!file || progress !== null || job?.running}>⬆ {t('admin.importBtn')}</button>
    {#if error}<p class="error">{error}</p>{/if}
  </section>
</div>

{#if job?.started}
  <section class="panel log">
    <h2>
      {#if job.running}⏳ {t('admin.importRunning')}{:else if job.ok}✅ {t('admin.importOk')}{:else}❌ {t('admin.importFail')}{/if}
      <small class="muted">{job.by} · {new Date(job.started).toLocaleString()}</small>
    </h2>
    <pre>{job.log}</pre>
    {#if job.ok}<p class="muted small">{t('admin.reloadHint')} <button onclick={() => location.reload()}>↻</button></p>{/if}
  </section>
{/if}

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 1rem;
    align-items: start;
  }
  h2 {
    margin: 0 0 0.6rem;
    font-size: 1.15rem;
    display: flex;
    gap: 0.6rem;
    align-items: baseline;
    flex-wrap: wrap;
  }
  h2 small {
    font-size: 0.8rem;
    font-weight: 400;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25rem 1rem;
    margin: 0 0 0.75rem;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
  }
  .up {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    align-items: flex-start;
  }
  .up p {
    margin: 0;
  }
  .small {
    font-size: 0.82rem;
  }
  .drop {
    width: 100%;
    box-sizing: border-box;
    border: 2px dashed var(--border);
    border-radius: 10px;
    padding: 1.2rem;
    text-align: center;
    cursor: pointer;
    color: var(--muted);
  }
  .drop.has {
    border-color: var(--accent);
    color: var(--text);
  }
  .drop input {
    display: none;
  }
  .bar {
    width: 100%;
    height: 8px;
    background: var(--bg);
    border-radius: 4px;
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
  }
  .log {
    margin-top: 1rem;
  }
  pre {
    margin: 0;
    max-height: 320px;
    overflow: auto;
    font-size: 0.8rem;
    background: var(--bg);
    padding: 0.6rem;
    border-radius: 8px;
    white-space: pre-wrap;
  }
</style>

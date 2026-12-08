<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href, navigate } from '../../lib/router.svelte.js';
  import { iconUrl } from '../../lib/pokemon.js';
  import { guides, newGuide, removeGuide, addGuide } from './store.svelte.js';

  let { core } = $props();
  let fileInput;

  function create() {
    const g = newGuide(t('guide.untitled'));
    navigate('/guide/edit', { id: g.id });
  }
  async function importFile(e) {
    const f = e.currentTarget.files?.[0];
    if (!f) return;
    try {
      const g = JSON.parse(await f.text());
      if (!Array.isArray(g.blocks)) throw new Error('Invalid guide file');
      const c = addGuide(g);
      navigate('/guide/edit', { id: c.id });
    } catch (err) {
      alert(err.message);
    }
    e.currentTarget.value = '';
  }
  const monsOf = (g) => g.blocks.filter((b) => b.kind === 'paste').flatMap((b) => b.mons).slice(0, 12);
</script>

<div class="head">
  <h1>📘 {t('guide.my')}</h1>
  <button class="primary" onclick={create}>{t('guide.new')}</button>
  <button onclick={() => fileInput.click()}>{t('guide.importJson')}</button>
  <input type="file" accept=".json,application/json" bind:this={fileInput} onchange={importFile} hidden />
</div>

{#if !guides.length}
  <p class="muted">{t('guide.empty')}</p>
{:else}
  <div class="grid">
    {#each guides as g (g.id)}
      <div class="panel card">
        <a href={href('/guide/edit', { id: g.id })} class="title">{g.title || t('guide.untitled')}</a>
        <div class="mons">
          {#each monsOf(g) as m}
            {@const p = core.species(m.species)}
            {#if p}<img src={iconUrl(p, m.shiny)} alt={p.name} title={m.nickname || p.name} />{/if}
          {/each}
        </div>
        <div class="foot">
          <small class="muted">{new Date(g.updated).toLocaleString()}</small>
          <button class="ghost" onclick={() => confirm(t('guide.confirmDelete')) && removeGuide(g.id)}>🗑</button>
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    margin-bottom: 1rem;
  }
  h1 {
    margin: 0.5rem 1rem 0.5rem 0;
    font-size: 1.6rem;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 1rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .title {
    font-weight: 700;
    font-size: 1.1rem;
    text-decoration: none;
  }
  .mons {
    display: flex;
    flex-wrap: wrap;
    min-height: 36px;
  }
  .mons img {
    width: 36px;
    height: 36px;
    image-rendering: pixelated;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
</style>

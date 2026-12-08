<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { href, navigate } from '../../lib/router.svelte.js';
  import { iconUrl } from '../../lib/pokemon.js';
  import { isOwner } from '../../lib/auth.svelte.js';
  import UserBadge from '../../components/UserBadge.svelte';
  import { guides, newGuide, removeGuide, addGuide } from './store.svelte.js';
  import { loadIndex, pending } from './published.svelte.js';

  let { core } = $props();
  let fileInput;
  let published = $state(null);
  $effect(() => {
    pending.index; // reload when this session publishes
    loadIndex().then((i) => (published = i));
  });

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
      delete c.publishedId;
      navigate('/guide/edit', { id: c.id });
    } catch (err) {
      alert(err.message);
    }
    e.currentTarget.value = '';
  }
  const draftMons = (g) =>
    g.blocks
      .filter((b) => b.kind === 'paste')
      .flatMap((b) => b.mons.map((m) => ({ s: m.species, sh: m.shiny })))
      .slice(0, 12);
</script>

{#snippet mons(list)}
  <div class="mons">
    {#each list as m}
      {@const p = core.species(m.s)}
      {#if p}<img src={iconUrl(p, m.sh)} alt={p.name} title={p.name} />{/if}
    {/each}
  </div>
{/snippet}

<h1>📘 {t('guide.published')}</h1>
{#if published === null}
  <p class="muted">{t('common.loading')}</p>
{:else if !published.length}
  <p class="muted">{t('guide.noPublished')}</p>
{:else}
  <div class="grid">
    {#each published as g (g.id)}
      <a class="panel card" href={href('/guide/p', { id: g.id })}>
        <span class="title">{g.title || t('guide.untitled')}</span>
        {@render mons(g.mons || [])}
        <div class="foot">
          <UserBadge login={g.author} small />
          <small class="muted">{new Date(g.updated).toLocaleDateString()}</small>
        </div>
      </a>
    {/each}
  </div>
{/if}

<div class="head">
  <h2>✎ {t('guide.my')}</h2>
  <button class="primary" onclick={create}>{t('guide.new')}</button>
  <button onclick={() => fileInput.click()}>{t('guide.importJson')}</button>
  <input type="file" accept=".json,application/json" bind:this={fileInput} onchange={importFile} hidden />
</div>
<p class="muted small">{isOwner() ? t('guide.draftsOwner') : t('guide.draftsLocal')}</p>

{#if !guides.length}
  <p class="muted">{t('guide.empty')}</p>
{:else}
  <div class="grid">
    {#each guides as g (g.id)}
      <div class="panel card">
        <a href={href('/guide/edit', { id: g.id })} class="title">{g.title || t('guide.untitled')}</a>
        {@render mons(draftMons(g))}
        <div class="foot">
          <small class="muted">
            {#if g.publishedId}<span class="pub">● {t('guide.isPublished')}</span> ·{/if}
            {new Date(g.updated).toLocaleString()}
          </small>
          <button class="ghost" onclick={() => confirm(t('guide.confirmDelete')) && removeGuide(g.id)} title={t('common.delete')}>🗑</button>
        </div>
      </div>
    {/each}
  </div>
{/if}

<style>
  h1 {
    margin: 0.5rem 0 1rem;
    font-size: 1.6rem;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    flex-wrap: wrap;
    margin-top: 2rem;
  }
  .head h2 {
    margin: 0 1rem 0 0;
  }
  .small {
    font-size: 0.82rem;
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
    color: var(--text);
    text-decoration: none;
  }
  a.card:hover {
    border-color: var(--accent);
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
    margin-top: auto;
  }
  .pub {
    color: var(--good);
  }
</style>

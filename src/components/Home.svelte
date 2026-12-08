<script>
  import { t } from '../lib/i18n.svelte.js';
  import { href } from '../lib/router.svelte.js';
  import { modules } from '../modules/registry.js';
  import { loadCore, loadJson } from '../lib/data.js';
  import { t as tt } from '../lib/i18n.svelte.js';

  let core = $state(null);
  let changelog = $state([]);
  loadCore().then((c) => (core = c));
  loadJson('changelog.json').then((c) => (changelog = c)).catch(() => {});
</script>

<section class="hero">
  <h1>PokeMMO <span class="accent">Helper</span></h1>
  <p class="muted">{t('app.tagline')}</p>
</section>

<h2>{t('home.modules')}</h2>
<div class="grid">
  {#each modules as m (m.id)}
    <a class="card panel" href={href(m.path)}>
      <span class="ico">{m.icon}</span>
      <h3>{t(m.nameKey)}</h3>
      <p class="muted">{t(m.descKey)}</p>
    </a>
  {/each}
  <div class="card panel soon"><span class="ico">🧩</span><p class="muted">{t('home.soon')}</p></div>
</div>

{#if core}
  <h2>{t('home.data')}</h2>
  <div class="panel stats">
    <div><b>{core.meta.counts.species}</b><span>Pokémon</span></div>
    <div><b>{core.meta.counts.moves}</b><span>Moves</span></div>
    <div><b>{core.meta.counts.items}</b><span>Items</span></div>
    <div><b>{core.meta.counts.encounters.toLocaleString()}</b><span>Encounters</span></div>
    <div><b>{core.meta.regions.reduce((s, r) => s + r.locations.length, 0)}</b><span>Locations</span></div>
  </div>

  <h2>{t('home.changelog')}</h2>
  {#if changelog.length}
    {#each changelog.slice(0, 3) as c}
      <details class="panel log">
        <summary>{new Date(c.date).toLocaleDateString()} — +{c.added.length} / −{c.removed.length}, {c.newSpecies.length} new species</summary>
        <ul>
          {#each c.added.slice(0, 200) as a}
            <li class="add">+ {core.dexById.get(a.p)?.name} — {a.region} / {a.loc} ({a.t}, {tt('season.' + a.s)})</li>
          {/each}
          {#each c.removed.slice(0, 200) as a}
            <li class="rem">− {core.dexById.get(a.p)?.name} — {a.region} / {a.loc} ({a.t}, {tt('season.' + a.s)})</li>
          {/each}
        </ul>
      </details>
    {/each}
  {:else}
    <p class="muted">{t('home.noChanges')}</p>
  {/if}
{/if}

<style>
  .hero {
    padding: 1.5rem 0 0.5rem;
  }
  h1 {
    font-size: 2.2rem;
    margin: 0;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 1rem;
  }
  .card {
    display: block;
    color: var(--text);
    text-decoration: none;
    transition: transform 0.12s, border-color 0.12s;
  }
  a.card:hover {
    transform: translateY(-2px);
    border-color: var(--accent);
  }
  .card h3 {
    margin: 0.3rem 0;
  }
  .ico {
    font-size: 2rem;
  }
  .soon {
    opacity: 0.6;
    border-style: dashed;
  }
  .stats {
    display: flex;
    flex-wrap: wrap;
    gap: 2rem;
  }
  .stats div {
    display: flex;
    flex-direction: column;
  }
  .stats b {
    font-size: 1.5rem;
    color: var(--accent);
  }
  .log ul {
    max-height: 300px;
    overflow: auto;
    font-size: 0.85rem;
  }
  .add {
    color: var(--good);
  }
  .rem {
    color: var(--bad);
  }
</style>

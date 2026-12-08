<script>
  import FatherList from './FatherList.svelte';
  import { t } from '../../lib/i18n.svelte.js';
  import { href } from '../../lib/router.svelte.js';
  import { iconUrl } from '../../lib/pokemon.js';
  import { fathersFor } from '../../lib/eggchain.js';

  let { fathers, dist, core, depth } = $props();
  let open = $state(null);
  const LABEL = { level: 'Lv.', tutor: 'Tutor', tm: 'TM', other: 'Special' };
  const how = (h) => h.map((m) => (m.kind === 'level' ? `Lv. ${m.level}` : LABEL[m.kind]) + (m.via ? ` (${m.via})` : '')).join(', ');
</script>

<div class="list" class:nested={depth > 0}>
  {#each fathers as x (x.f.id)}
    <div class="f">
      <button class="row" class:chain={x.dist > 0} onclick={() => (open = open === x.f.id ? null : x.f.id)} disabled={x.dist === 0}>
        <img src={iconUrl(x.f)} alt="" />
        <b>{x.f.name}</b>
        {#if x.dist === 0}
          <span class="tag ok">{how(x.how)}</span>
        {:else}
          <span class="tag">{t('egg.steps', { n: x.dist })}</span>
          <span class="muted">{open === x.f.id ? '▾' : '▸'}</span>
        {/if}
        <a class="dexl" href={href('/dex', { id: x.f.id })} onclick={(e) => e.stopPropagation()}>↗</a>
      </button>
      {#if open === x.f.id && depth < 4}
        <FatherList fathers={fathersFor(x.f, dist, core).filter((y) => y.dist < x.dist)} {dist} {core} depth={depth + 1} />
      {/if}
    </div>
  {/each}
</div>

<style>
  .list {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .nested {
    margin: 0.25rem 0 0.4rem 1.6rem;
    padding-left: 0.8rem;
    border-left: 2px dashed var(--border);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    text-align: left;
    padding: 0.2rem 0.6rem;
  }
  .row:disabled {
    opacity: 1;
    cursor: default;
  }
  .row img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
  }
  .tag {
    font-size: 0.75rem;
    padding: 0.05rem 0.4rem;
    border-radius: 4px;
    background: var(--panel);
    border: 1px solid var(--border);
    color: var(--warn);
  }
  .tag.ok {
    color: var(--good);
  }
  .dexl {
    margin-left: auto;
    text-decoration: none;
  }
</style>

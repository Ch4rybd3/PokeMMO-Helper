<script>
  import Sprite from '../../components/Sprite.svelte';
  import TypeBadge from '../../components/TypeBadge.svelte';
  import ItemIcon from '../../components/ItemIcon.svelte';
  import { STATS, TYPE_COLORS, calcStats, natureOf } from '../../lib/pokemon.js';
  import { renderMarkdown } from '../../lib/markdown.js';
  import { t } from '../../lib/i18n.svelte.js';

  let { mon, core, resolve } = $props();
  let p = $derived(core.species(mon.species));
  let item = $derived(mon.item ? core.item(mon.item) : null);
  let stats = $derived(p ? calcStats(p.stats, { level: mon.level || 50, evs: mon.evs, ivs: mon.ivs, nature: mon.nature }) : null);
  let nat = $derived(natureOf(mon.nature));
  let evLine = $derived(
    mon.evs
      .map((v, i) => (v ? `${v} ${STATS[i]}` : null))
      .filter(Boolean)
      .join(' / '),
  );
  let ivLine = $derived(
    mon.ivs
      .map((v, i) => (v !== 31 ? `${v} ${STATS[i]}` : null))
      .filter(Boolean)
      .join(' / '),
  );
  let notes = $derived(mon.notes ? renderMarkdown(mon.notes, resolve) : '');
</script>

<article class="mon" id="mon-{mon.uid}">
  {#if mon.option}<span class="opt">{mon.option}</span>{/if}
  <div class="top">
    {#if p}<Sprite {p} shiny={mon.shiny} size={84} />{:else}<span class="nospr">?</span>{/if}
    <div class="info">
      <h3>{mon.nickname || mon.species || '—'}{#if mon.gender}<small> {mon.gender === 'F' ? '♀' : '♂'}</small>{/if}</h3>
      {#if mon.nickname && mon.species}<div class="muted small">{mon.species}</div>{/if}
      {#if p}<div class="types">{#each p.types as ty}<TypeBadge type={ty} small />{/each}</div>{/if}
      {#if item}<div class="small"><ItemIcon {item} /></div>{:else if mon.item}<div class="small">@ {mon.item}</div>{/if}
    </div>
  </div>
  <div class="small kv">
    {#if mon.ability}<span><b>{t('guide.ability')}</b> {mon.ability}</span>{/if}
    {#if mon.nature}<span><b>{t('guide.nature')}</b> {mon.nature}</span>{/if}
    <span><b>{t('common.level')}</b> {mon.level}</span>
    {#if evLine}<span><b>EVs</b> {evLine}</span>{/if}
    {#if ivLine}<span><b>IVs</b> {ivLine}</span>{/if}
  </div>
  <ul class="moves">
    {#each mon.moves.filter((a) => a.some(Boolean)) as alts}
      <li>
        {#each alts.filter(Boolean) as name, j}
          {@const mv = core.move(name)}
          {#if j}<span class="muted"> / </span>{/if}
          <span class="mv" class:alt={j > 0} style:--c={mv ? TYPE_COLORS[mv.type] : 'var(--border)'} title={mv ? `${mv.type} · ${mv.cat} · ${mv.pow || '—'} BP · ${mv.acc || '—'}%` : ''}>{name}</span>
        {/each}
      </li>
    {/each}
  </ul>
  {#if stats}
    <div class="stats" title={t('guide.stats', { n: mon.level })}>
      {#each stats as v, i}
        <span class:plus={nat && nat[1] !== nat[2] && nat[1] === i} class:minus={nat && nat[1] !== nat[2] && nat[2] === i}><small>{STATS[i]}</small>{v}</span>
      {/each}
    </div>
  {/if}
  {#if notes}<div class="md notes">{@html notes}</div>{/if}
</article>

<style>
  .mon {
    position: relative;
    height: 100%;
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.7rem;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
  }
  .opt {
    position: absolute;
    top: -0.55rem;
    left: 0.7rem;
    background: var(--accent);
    color: #1b1400;
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.05rem 0.45rem;
    border-radius: 999px;
  }
  .top {
    display: flex;
    gap: 0.5rem;
    align-items: center;
  }
  .nospr {
    width: 84px;
    height: 84px;
    display: grid;
    place-items: center;
    font-size: 2rem;
    color: var(--muted);
  }
  h3 {
    margin: 0;
    font-size: 1.05rem;
  }
  .types {
    display: flex;
    gap: 0.2rem;
    margin: 0.2rem 0;
  }
  .small {
    font-size: 0.82rem;
  }
  .kv {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 0.8rem;
  }
  .kv b {
    color: var(--muted);
    font-weight: 500;
  }
  .moves {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.25rem;
  }
  .mv {
    font-size: 0.85rem;
    border-left: 3px solid var(--c);
    padding-left: 0.35rem;
  }
  .mv.alt {
    border-left: 0;
    padding-left: 0;
    color: var(--muted);
  }
  .stats {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    text-align: center;
    font-size: 0.85rem;
    font-weight: 600;
    background: var(--panel);
    border-radius: 6px;
    padding: 0.2rem;
  }
  .stats small {
    display: block;
    font-size: 0.65rem;
    color: var(--muted);
    font-weight: 400;
  }
  .plus {
    color: var(--good);
  }
  .minus {
    color: var(--bad);
  }
  .notes {
    font-size: 0.88rem;
    border-top: 1px solid var(--border);
    padding-top: 0.4rem;
  }
</style>

<script>
  import Sprite from '../../components/Sprite.svelte';
  import TypeBadge from '../../components/TypeBadge.svelte';
  import ItemIcon from '../../components/ItemIcon.svelte';
  import { t } from '../../lib/i18n.svelte.js';
  import { seasonList } from '../../lib/clock.svelte.js';
  import { wildMovesetRange, TYPE_COLORS } from '../../lib/pokemon.js';
  import { moveRisk, abilityRisk, itemRisk, RISK_CATS } from '../../lib/risks.js';

  /** e: merged encounter { p, t, h, min, max, seasons:Set, r:[m,d,n], fl } */
  let { e, core, timeIdx, shiny } = $props();

  let p = $derived(core.dexById.get(e.p));
  let moves = $derived(
    wildMovesetRange(p.lv, e.min, e.max)
      .map((m) => ({ ...m, move: core.movesById.get(m.id) }))
      .filter((m) => m.move)
      .map((m) => ({ ...m, risk: moveRisk(m.move.name) })),
  );
  let abilities = $derived(p.abilities.filter(Boolean).map((a, i) => ({ name: a, hidden: i === 2, risk: abilityRisk(a) })));
  let held = $derived(p.held.map((id) => core.itemById(id)).filter(Boolean).map((it) => ({ it, risk: itemRisk(it.name) })));
  let risks = $derived([
    ...moves.filter((m) => m.risk).map((m) => ({ label: m.move.name, cat: m.risk.cat, tip: m.risk.tip, partial: !m.always })),
    ...abilities.filter((a) => a.risk).map((a) => ({ label: a.name, cat: 'ability', tip: a.risk, partial: a.hidden })),
    ...held.filter((h) => h.risk).map((h) => ({ label: h.it.name, cat: 'heldItem', tip: h.risk })),
  ]);

  const rarityClass = (r) => {
    const v = parseFloat(r);
    if (isNaN(v)) return 'special';
    if (v <= 5) return 'rare';
    if (v <= 15) return 'uncommon';
    return 'common';
  };
  const TIME_ICONS = ['🌅', '☀️', '🌙'];
  const catColor = (c) => RISK_CATS[c]?.color || (c === 'ability' ? '#ffb020' : '#8fd14f');
  const catLabel = (c) => t(RISK_CATS[c]?.key || 'risk.' + c);
</script>

<article class="enc panel" class:danger={risks.length}>
  <div class="id">
    <Sprite {p} {shiny} size={80} />
    <div>
      <h3>{p.name} <small class="muted">#{p.id}</small></h3>
      <div class="types">{#each p.types as ty}<TypeBadge type={ty} small />{/each}</div>
      <div class="lv">{t('common.level')} {e.min === e.max ? e.min : `${e.min}–${e.max}`}</div>
    </div>
  </div>

  <div class="rar">
    {#if timeIdx === -1}
      {#each e.r as r, i}
        <span class="chip r-{rarityClass(r)}" class:absent={r === '--'} title={t('time.' + ['morning', 'day', 'night'][i])}>{TIME_ICONS[i]} {r}</span>
      {/each}
    {:else}
      <span class="chip big r-{rarityClass(e.r[timeIdx])}">{e.r[timeIdx]}</span>
    {/if}
    {#if e.h}<span class="chip horde">{t('nmls.horde', { n: e.h })}</span>{/if}
    {#if e.showSeasons && seasonList(e.seasons)[0] !== 'ANY'}
      {#each seasonList(e.seasons) as s}<span class="chip">{t('season.' + s)}</span>{/each}
    {/if}
    <span class="chip muted" title={t('nmls.catch')}>◓ {p.catch}</span>
  </div>

  <div class="col">
    <div class="lbl">{t('nmls.abilities')}</div>
    <div class="list">
      {#each abilities as a}
        <span class="chip" class:bad={a.risk} title={a.risk || ''}>{a.name}{a.hidden ? ' (H)' : ''}</span>
      {/each}
    </div>
    {#if held.length}
      <div class="lbl">{t('nmls.held')}</div>
      <div class="list">
        {#each held as h}<span class="chip" class:bad={h.risk}><ItemIcon item={h.it} /></span>{/each}
      </div>
    {/if}
  </div>

  <div class="col">
    <div class="lbl">{t('nmls.moves')}</div>
    <div class="list">
      {#each moves as m}
        <span
          class="move"
          class:partial={!m.always}
          style:--c={TYPE_COLORS[m.move.type]}
          style:--rc={m.risk ? catColor(m.risk.cat) : null}
          class:risky={m.risk}
          title="{m.move.type} · {m.move.cat} · {m.move.pow || '—'} BP · {m.move.acc || '—'}%{m.always ? '' : ' · ' + t('nmls.possible')}"
        >
          {m.move.name}
        </span>
      {/each}
    </div>
  </div>

  <div class="col risks">
    <div class="lbl">{t('nmls.risks')}</div>
    {#if risks.length}
      <ul>
        {#each risks as r}
          <li>
            <span class="cat" style:background={catColor(r.cat)}>{catLabel(r.cat)}</span>
            <b>{r.label}</b>{#if r.partial}<small class="muted"> *</small>{/if}
            <div class="tip">→ {r.tip}</div>
          </li>
        {/each}
      </ul>
    {:else}
      <span class="safe">✓ {t('nmls.safe')}</span>
    {/if}
  </div>
</article>

<style>
  .enc {
    display: grid;
    grid-template-columns: minmax(200px, 1.1fr) minmax(110px, 0.6fr) minmax(170px, 1fr) minmax(200px, 1.2fr) minmax(220px, 1.4fr);
    gap: 0.9rem;
    align-items: start;
    padding: 0.75rem 1rem;
  }
  .enc.danger {
    border-left: 3px solid var(--bad);
  }
  .id {
    display: flex;
    gap: 0.6rem;
    align-items: center;
  }
  h3 {
    margin: 0 0 0.2rem;
    font-size: 1rem;
  }
  .types {
    display: flex;
    gap: 0.25rem;
  }
  .lv {
    margin-top: 0.25rem;
    font-weight: 600;
  }
  .rar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem;
    align-content: flex-start;
  }
  .big {
    font-size: 1rem;
    font-weight: 700;
  }
  .r-common {
    color: var(--good);
  }
  .r-uncommon {
    color: var(--warn);
  }
  .r-rare {
    color: var(--bad);
  }
  .r-special {
    color: #c08bff;
  }
  .absent {
    opacity: 0.35;
  }
  .horde {
    background: var(--accent-soft);
    color: var(--accent);
  }
  .lbl {
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--muted);
    margin: 0.15rem 0 0.25rem;
  }
  .list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .chip.bad {
    border-color: var(--bad);
    color: var(--bad);
  }
  .move {
    font-size: 0.8rem;
    padding: 0.1rem 0.45rem;
    border-radius: 5px;
    border-left: 3px solid var(--c);
    background: var(--panel-2);
  }
  .move.partial {
    opacity: 0.6;
    font-style: italic;
  }
  .move.risky {
    background: color-mix(in srgb, var(--rc) 22%, transparent);
    outline: 1px solid var(--rc);
    font-weight: 600;
    opacity: 1;
  }
  .risks ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: 0.85rem;
  }
  .cat {
    color: #111;
    font-size: 0.65rem;
    font-weight: 700;
    padding: 0 0.3rem;
    border-radius: 3px;
    margin-right: 0.3rem;
    text-transform: uppercase;
  }
  .tip {
    color: var(--muted);
    font-size: 0.8rem;
  }
  .safe {
    color: var(--good);
    font-size: 0.9rem;
  }
  @media (max-width: 1100px) {
    .enc {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (max-width: 600px) {
    .enc {
      grid-template-columns: 1fr;
    }
  }
</style>

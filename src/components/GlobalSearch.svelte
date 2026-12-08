<script>
  import { loadCore } from '../lib/data.js';
  import { t } from '../lib/i18n.svelte.js';
  import { href, navigate } from '../lib/router.svelte.js';
  import { iconUrl, itemIconUrl, TYPE_COLORS } from '../lib/pokemon.js';
  import { modules } from '../modules/registry.js';
  import { guides } from '../modules/guide/store.svelte.js';
  import { listGuides } from '../modules/guide/server.svelte.js';

  let { onclose } = $props();
  let q = $state('');
  let active = $state(0);
  let core = $state(null);
  let published = $state([]);
  let input;
  loadCore().then((c) => (core = c));
  listGuides().then((i) => (published = i)).catch(() => {});
  $effect(() => input?.focus());

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function match(label, s) {
    const l = norm(label);
    return l.startsWith(s) ? 2 : l.includes(s) ? 1 : 0;
  }
  let results = $derived.by(() => {
    const s = norm(q.trim());
    if (!s || !core) return [];
    const out = [];
    const add = (group, list, max) => {
      const scored = list.map((x) => ({ ...x, score: match(x.label, s) })).filter((x) => x.score);
      scored.sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
      for (const x of scored.slice(0, max)) out.push({ ...x, group });
    };
    add('search.modules', modules.map((m) => ({ label: t(m.nameKey), icon: null, emoji: m.icon, to: [m.path, {}] })), 3);
    add('search.pokemon', core.dex.map((p) => ({ label: p.name, img: iconUrl(p), hint: '#' + p.id, to: ['/dex', { id: p.id }] })), 8);
    add('search.moves', core.moves.map((m) => ({ label: m.name, color: TYPE_COLORS[m.type], hint: `${m.type} · ${m.cat}`, to: ['/movefinder', { m: m.id }] })), 6);
    add('search.locations', core.meta.regions.flatMap((r) => r.locations.map((l) => ({ label: l, hint: r.name, emoji: '📍', to: ['/nmls', { region: r.name, loc: l }] }))), 6);
    add('search.items', core.items.map((i) => ({ label: i.name, img: itemIconUrl(i), hint: t('search.heldBy'), to: ['/dex', { item: i.id }] })), 5);
    add('search.guides', [...published.map((g) => ({ label: g.title, emoji: '📘', hint: g.author?.login, to: ['/guide/p', { id: g.id }] })), ...guides.map((g) => ({ label: g.title || '—', emoji: '✎', hint: t('guide.my'), to: ['/guide/edit', { id: g.id }] }))], 5);
    return out;
  });
  $effect(() => {
    results;
    active = 0;
  });

  function go(r) {
    navigate(r.to[0], r.to[1]);
    onclose();
  }
  function key(e) {
    if (e.key === 'ArrowDown') {
      active = Math.min(active + 1, results.length - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      active = Math.max(active - 1, 0);
      e.preventDefault();
    } else if (e.key === 'Enter' && results[active]) go(results[active]);
    else if (e.key === 'Escape') onclose();
  }
</script>

<div class="backdrop" onclick={onclose} role="presentation"></div>
<div class="dlg panel" role="dialog" aria-label={t('search.title')}>
  <input bind:this={input} bind:value={q} onkeydown={key} placeholder={t('search.placeholder')} type="search" />
  {#if q.trim() && !results.length}
    <p class="muted empty">{t('search.none')}</p>
  {/if}
  <ul>
    {#each results as r, i}
      {#if i === 0 || results[i - 1].group !== r.group}<li class="grp">{t(r.group)}</li>{/if}
      <li>
        <a href={href(r.to[0], r.to[1])} class:on={i === active} onclick={(e) => { e.preventDefault(); go(r); }} onmouseenter={() => (active = i)}>
          {#if r.img}<img src={r.img} alt="" />{:else if r.emoji}<span class="em">{r.emoji}</span>{:else if r.color}<span class="dot" style:background={r.color}></span>{/if}
          <span>{r.label}</span>
          {#if r.hint}<small class="muted">{r.hint}</small>{/if}
        </a>
      </li>
    {/each}
  </ul>
  <div class="foot muted">↑↓ · Enter · Esc</div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 90;
    background: rgb(0 0 0 / 0.5);
  }
  .dlg {
    position: fixed;
    z-index: 91;
    top: 10vh;
    left: 50%;
    transform: translateX(-50%);
    width: min(600px, calc(100vw - 2rem));
    max-height: 75vh;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    box-shadow: var(--shadow);
  }
  input {
    font-size: 1.1rem;
    padding: 0.6rem 0.8rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    overflow: auto;
  }
  .grp {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--muted);
    padding: 0.5rem 0.5rem 0.2rem;
  }
  a {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.5rem;
    border-radius: 6px;
    color: var(--text);
    text-decoration: none;
  }
  a.on {
    background: var(--accent-soft);
  }
  img {
    width: 32px;
    height: 32px;
    object-fit: contain;
    image-rendering: pixelated;
  }
  .em {
    width: 32px;
    text-align: center;
  }
  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    margin: 0 10px;
  }
  small {
    margin-left: auto;
  }
  .empty {
    margin: 0.5rem;
  }
  .foot {
    font-size: 0.72rem;
    text-align: right;
  }
</style>

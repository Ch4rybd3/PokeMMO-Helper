<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { toId } from '../../lib/data.js';
  import { TYPE_COLORS } from '../../lib/pokemon.js';
  import { uid, emptyMon } from '../../lib/showdown.js';
  import { handleWikiClick } from '../../lib/markdown.js';
  import TextBlock from './TextBlock.svelte';
  import PasteBlock from './PasteBlock.svelte';

  let { core, guide, editing } = $props();

  // Wikilink resolver: pastes & Pokémon of this guide first, then moves, items, species.
  let resolve = $derived.by(() => {
    const anchors = new Map();
    for (const b of guide.blocks) {
      if (b.kind !== 'paste') continue;
      if (b.name && !anchors.has(toId(b.name))) anchors.set(toId(b.name), { kind: 'paste', anchor: 'paste-' + b.id, title: b.name });
      for (const m of b.mons) {
        const title = [m.nickname, m.species, m.option].filter(Boolean).join(' · ');
        for (const key of [m.nickname, m.species, `${b.name}#${m.nickname || m.species}`]) {
          if (key && !anchors.has(toId(key))) anchors.set(toId(key), { kind: 'mon', anchor: 'mon-' + m.uid, title });
        }
      }
    }
    return (target) => {
      const id = toId(target);
      if (anchors.has(id)) return anchors.get(id);
      const mv = core.movesByName.get(id);
      if (mv) return { kind: 'move', color: TYPE_COLORS[mv.type], title: `${mv.type} · ${mv.cat} · ${mv.pow || '—'} BP · ${mv.acc || '—'}% · ${mv.pp} PP` };
      const it = core.itemsByName.get(id);
      if (it) return { kind: 'item', title: it.desc };
      const p = core.dexByName.get(id);
      if (p) return { kind: 'species', color: TYPE_COLORS[p.types[0]], title: `${p.types.join('/')} · ${p.stats.join('/')}` };
      return null;
    };
  });

  function move(i, d) {
    const j = i + d;
    if (j < 0 || j >= guide.blocks.length) return;
    const [b] = guide.blocks.splice(i, 1);
    guide.blocks.splice(j, 0, b);
  }
  const addText = () => guide.blocks.push({ id: uid(), kind: 'text', md: '' });
  const addPaste = () =>
    guide.blocks.push({ id: uid(), kind: 'paste', name: `Team ${guide.blocks.filter((b) => b.kind === 'paste').length + 1}`, mons: [emptyMon()] });
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="doc" class:editing onclick={handleWikiClick}>
  {#each guide.blocks as block, i (block.id)}
    <section class="block">
      {#if editing}
        <div class="ctrl">
          <button class="icon ghost" title={t('guide.up')} onclick={() => move(i, -1)} disabled={i === 0}>↑</button>
          <button class="icon ghost" title={t('guide.down')} onclick={() => move(i, 1)} disabled={i === guide.blocks.length - 1}>↓</button>
          <button class="icon ghost" title={t('common.delete')} onclick={() => guide.blocks.splice(i, 1)}>✕</button>
        </div>
      {/if}
      {#if block.kind === 'text'}
        <TextBlock {block} {editing} {resolve} />
      {:else}
        <PasteBlock {block} {editing} {resolve} {core} />
      {/if}
    </section>
  {/each}

  {#if editing}
    <div class="add">
      <button onclick={addText}>{t('guide.addText')}</button>
      <button onclick={addPaste}>{t('guide.addPaste')}</button>
    </div>
  {/if}
</div>

<style>
  .doc {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
  .block {
    position: relative;
  }
  .editing .block {
    padding-right: 2.2rem;
  }
  .ctrl {
    position: absolute;
    right: 0;
    top: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
  }
  .add {
    display: flex;
    gap: 0.5rem;
    justify-content: center;
    padding: 1rem;
    border: 1px dashed var(--border);
    border-radius: 12px;
  }
</style>

<script>
  import { renderMarkdown } from '../../lib/markdown.js';

  let { block, editing, resolve } = $props();
  let ta = $state();
  let color = $state('#ff5c5c');
  let html = $derived(renderMarkdown(block.md, resolve));

  // Wrap the selection (or insert a template) in the textarea.
  function wrap(before, after = '', placeholder = 'text') {
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = block.md.slice(s, e) || placeholder;
    block.md = block.md.slice(0, s) + before + sel + after + block.md.slice(e);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + before.length, s + before.length + sel.length);
    });
  }
  function linePrefix(prefix) {
    const s = ta.selectionStart;
    const lineStart = block.md.lastIndexOf('\n', s - 1) + 1;
    block.md = block.md.slice(0, lineStart) + prefix + block.md.slice(lineStart);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(s + prefix.length, s + prefix.length);
    });
  }
  const insert = (text) => wrap(text, '', '');
  const TOOLS = [
    ['H1', () => linePrefix('# '), 'Title'],
    ['H2', () => linePrefix('## '), 'Heading'],
    ['H3', () => linePrefix('### '), 'Subheading'],
    ['B', () => wrap('**', '**'), 'Bold'],
    ['I', () => wrap('*', '*'), 'Italic'],
    ['S', () => wrap('~~', '~~'), 'Strikethrough'],
    ['🖍', () => wrap('==', '=='), 'Highlight'],
    ['•', () => linePrefix('- '), 'List'],
    ['1.', () => linePrefix('1. '), 'Numbered list'],
    ['❝', () => linePrefix('> '), 'Quote'],
    ['💡', () => insert('\n> [!TIP]\n> '), 'Tip callout'],
    ['⚠', () => insert('\n> [!WARNING]\n> '), 'Warning callout'],
    ['⊞', () => insert('\n| Col 1 | Col 2 |\n| --- | --- |\n| a | b |\n'), 'Table'],
    ['🔗', () => wrap('[', '](https://)', 'link'), 'Link'],
    ['🖼', () => insert('![alt](https://)'), 'Image'],
    ['[[ ]]', () => wrap('[[', ']]', 'Pokémon'), 'Wikilink'],
    ['―', () => insert('\n---\n'), 'Separator'],
    ['</>', () => wrap('`', '`'), 'Code'],
  ];
</script>

{#if editing}
  <div class="panel editor">
    <div class="tools">
      {#each TOOLS as [label, fn, title]}
        <button class="icon" {title} onclick={fn}>{label}</button>
      {/each}
      <span class="color">
        <input type="color" bind:value={color} title="Color" />
        <button class="icon" title="Colored text" onclick={() => wrap(`<span style="color:${color}">`, '</span>')} style:color>A</button>
      </span>
    </div>
    <div class="split">
      <textarea bind:this={ta} bind:value={block.md} rows="8" placeholder="Markdown…"></textarea>
      <div class="md preview">{@html html}</div>
    </div>
  </div>
{:else if block.md.trim()}
  <div class="md">{@html html}</div>
{/if}

<style>
  .editor {
    padding: 0.5rem;
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
    margin-bottom: 0.5rem;
  }
  .tools button {
    min-width: 2rem;
    font-weight: 700;
    font-size: 0.85rem;
  }
  .color {
    display: inline-flex;
    align-items: center;
    gap: 0.1rem;
  }
  .color input {
    width: 28px;
    height: 28px;
    padding: 0;
    border: 0;
    background: none;
  }
  .split {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  textarea {
    width: 100%;
    min-height: 180px;
    resize: vertical;
    font-family: ui-monospace, monospace;
    font-size: 0.85rem;
  }
  .preview {
    border: 1px dashed var(--border);
    border-radius: 8px;
    padding: 0.5rem 0.8rem;
    overflow: auto;
    max-height: 500px;
  }
  @media (max-width: 800px) {
    .split {
      grid-template-columns: 1fr;
    }
  }
</style>

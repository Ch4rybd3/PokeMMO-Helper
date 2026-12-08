<script>
  // Generic accessible autocomplete. options: [{ value, label, icon? }]
  let { options = [], value = $bindable(''), placeholder = '', onselect = () => {}, limit = 30, clearOnSelect = false, id } = $props();
  let open = $state(false);
  let active = $state(0);
  let query = $state('');
  let inputEl;

  $effect(() => {
    if (!open) query = value ?? '';
  });

  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  let filtered = $derived.by(() => {
    const q = norm(query.trim());
    if (!q) return options.slice(0, limit);
    const starts = [];
    const contains = [];
    for (const o of options) {
      const l = norm(o.label);
      if (l.startsWith(q)) starts.push(o);
      else if (l.includes(q)) contains.push(o);
      if (starts.length >= limit) break;
    }
    return starts.concat(contains).slice(0, limit);
  });

  function choose(o) {
    value = clearOnSelect ? '' : o.label;
    query = value;
    open = false;
    onselect(o);
  }
  function key(e) {
    if (e.key === 'ArrowDown') {
      open = true;
      active = Math.min(active + 1, filtered.length - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      active = Math.max(active - 1, 0);
      e.preventDefault();
    } else if (e.key === 'Enter' && open && filtered[active]) {
      choose(filtered[active]);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      open = false;
    }
  }
</script>

<div class="ac">
  <input
    {id}
    bind:this={inputEl}
    type="text"
    {placeholder}
    autocomplete="off"
    bind:value={query}
    onfocus={(e) => {
      open = true;
      e.currentTarget.select();
    }}
    oninput={() => {
      open = true;
      active = 0;
      value = query;
    }}
    onblur={() => setTimeout(() => (open = false), 150)}
    onkeydown={key}
  />
  {#if open && filtered.length}
    <ul role="listbox">
      {#each filtered as o, i (o.value)}
        <li role="option" aria-selected={i === active} class:active={i === active} onmousedown={() => choose(o)}>
          {#if o.icon}<img src={o.icon} alt="" loading="lazy" />{/if}
          <span>{o.label}</span>
          {#if o.hint}<small>{o.hint}</small>{/if}
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .ac {
    position: relative;
    min-width: 0;
  }
  input {
    width: 100%;
  }
  ul {
    position: absolute;
    z-index: 50;
    left: 0;
    right: 0;
    top: calc(100% + 2px);
    max-height: 320px;
    overflow: auto;
    margin: 0;
    padding: 0.25rem;
    list-style: none;
    background: var(--panel-2);
    border: 1px solid var(--border);
    border-radius: 8px;
    box-shadow: var(--shadow);
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.3rem 0.5rem;
    border-radius: 6px;
    cursor: pointer;
  }
  li.active,
  li:hover {
    background: var(--accent-soft);
  }
  img {
    width: 32px;
    height: 32px;
    image-rendering: pixelated;
    object-fit: contain;
  }
  small {
    margin-left: auto;
    color: var(--muted);
  }
</style>

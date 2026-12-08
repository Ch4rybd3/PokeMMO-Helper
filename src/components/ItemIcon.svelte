<script>
  import { itemIconUrl } from '../lib/pokemon.js';
  let { item, showName = true } = $props();
</script>

{#if item}
  <span class="item" title={item.desc}>
    <img src={itemIconUrl(item)} alt="" loading="lazy" onerror={(e) => (e.currentTarget.style.visibility = 'hidden')} />
    {#if showName}<span>{item.name}</span>{/if}
  </span>
{/if}

<style>
  .item {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    white-space: nowrap;
  }
  img {
    width: 24px;
    height: 24px;
    image-rendering: pixelated;
  }
</style>

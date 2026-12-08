<script>
  import { spriteUrls } from '../lib/pokemon.js';
  import { settings } from '../lib/settings.svelte.js';

  /** @type {{ p: any, shiny?: boolean, size?: number, animated?: boolean }} */
  let { p, shiny = settings.shiny, size = 72, animated = settings.animated } = $props();
  let urls = $derived(spriteUrls(p, { shiny, animated }));
  let idx = $state(0);
  $effect(() => {
    urls;
    idx = 0;
  });
</script>

<span class="sprite" style:width="{size}px" style:height="{size}px">
  {#if urls[idx]}
    <img src={urls[idx]} alt={p.name} loading="lazy" onerror={() => idx++} />
  {/if}
</span>

<style>
  .sprite {
    display: inline-flex;
    align-items: flex-end;
    justify-content: center;
    flex: none;
  }
  img {
    max-width: 100%;
    max-height: 100%;
    image-rendering: pixelated;
  }
</style>

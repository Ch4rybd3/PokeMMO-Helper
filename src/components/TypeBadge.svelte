<script>
  import { TYPE_COLORS } from '../lib/pokemon.js';
  let { type, small = false } = $props();
</script>

<span class="type" class:small style:background={TYPE_COLORS[type] || '#777'}>{type}</span>

<style>
  .type {
    display: inline-block;
    color: #fff;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    padding: 0.12rem 0.45rem;
    border-radius: 4px;
    text-shadow: 0 1px 1px rgb(0 0 0 / 0.45);
    line-height: 1.3;
  }
  .small {
    font-size: 0.62rem;
    padding: 0.05rem 0.3rem;
  }
</style>

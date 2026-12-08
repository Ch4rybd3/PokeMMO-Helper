<script>
  let { login, role = null, small = false } = $props();
</script>

<span class="ub" class:small>
  <b>{login}</b>
  {#if role === 'owner'}<span class="tag owner">OWNER</span>{:else if role === 'editor'}<span class="tag editor">EDITOR</span>{/if}
</span>

<style>
  .ub {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  b {
    color: var(--accent);
  }
  .tag {
    font-size: 0.62rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    padding: 0.05rem 0.35rem;
    border-radius: 4px;
  }
  .owner {
    background: linear-gradient(135deg, #ffcb3d, #ff8a3d);
    color: #1b1400;
  }
  .editor {
    background: color-mix(in srgb, var(--accent) 20%, transparent);
    color: var(--accent);
  }
  .small {
    font-size: 0.85rem;
  }
</style>

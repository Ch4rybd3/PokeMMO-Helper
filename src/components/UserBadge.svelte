<script>
  import { isOwnerLogin } from '../lib/auth.svelte.js';
  let { login, avatar = null, small = false } = $props();
</script>

<span class="ub" class:small>
  {#if avatar}<img src={avatar} alt="" />{/if}
  <b>{login}</b>
  {#if isOwnerLogin(login)}<span class="tag">OWNER</span>{/if}
</span>

<style>
  .ub {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
  }
  img {
    width: 22px;
    height: 22px;
    border-radius: 50%;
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
    background: linear-gradient(135deg, #ffcb3d, #ff8a3d);
    color: #1b1400;
  }
  .small {
    font-size: 0.85rem;
  }
</style>

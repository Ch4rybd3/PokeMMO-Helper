<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { route, setQuery } from '../../lib/router.svelte.js';
  import { auth, isOwner } from '../../lib/auth.svelte.js';
  import UserBadge from '../../components/UserBadge.svelte';
  import Account from './Account.svelte';
  import Users from './Users.svelte';
  import DataImport from './DataImport.svelte';

  let tab = $derived(isOwner() ? route.query.tab || 'account' : 'account');
  const TABS = [
    ['account', '👤', 'admin.account'],
    ['users', '👥', 'admin.users'],
    ['data', '📦', 'admin.data'],
  ];
</script>

{#if !auth.ready}
  <p class="muted">{t('common.loading')}</p>
{:else if !auth.user}
  <p class="muted">{t('admin.needLogin')}</p>
{:else}
  <div class="head">
    <h1>{t('admin.name')}</h1>
    <UserBadge login={auth.user.login} role={auth.user.role} />
  </div>
  {#if isOwner()}
    <div class="tabs">
      {#each TABS as [id, icon, key]}
        <button class:on={tab === id} onclick={() => setQuery({ tab: id === 'account' ? '' : id })}>{icon} {t(key)}</button>
      {/each}
    </div>
  {/if}
  {#if tab === 'users'}
    <Users />
  {:else if tab === 'data'}
    <DataImport />
  {:else}
    <Account />
  {/if}
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    gap: 1rem;
    margin: 0.5rem 0 1rem;
  }
  h1 {
    margin: 0;
    font-size: 1.6rem;
  }
  .tabs {
    display: flex;
    gap: 0.4rem;
    margin-bottom: 1rem;
    flex-wrap: wrap;
  }
  .tabs button.on {
    background: var(--accent-soft);
    color: var(--accent);
    border-color: var(--accent);
  }
</style>

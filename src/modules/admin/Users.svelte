<script>
  import { t } from '../../lib/i18n.svelte.js';
  import { api } from '../../lib/api.js';
  import { auth } from '../../lib/auth.svelte.js';
  import UserBadge from '../../components/UserBadge.svelte';

  const ROLES = ['owner', 'editor', 'user'];
  let users = $state(null);
  let error = $state('');
  let login = $state('');
  let role = $state('editor');
  let reveal = $state(null); // { login, password } shown once

  async function load() {
    try {
      users = await api('admin/users');
    } catch (e) {
      error = e.message;
    }
  }
  load();

  async function act(fn) {
    error = '';
    try {
      await fn();
      await load();
    } catch (e) {
      error = e.message;
    }
  }
  const create = (e) => {
    e.preventDefault();
    act(async () => {
      const r = await api('admin/users', { method: 'POST', body: { login: login.trim(), role } });
      reveal = { login: login.trim(), password: r.password };
      login = '';
    });
  };
  const setRole = (u, r) => act(() => api(`admin/users/${u.id}`, { method: 'PATCH', body: { role: r } }));
  const reset = (u) =>
    confirm(t('admin.confirmReset', { login: u.login })) &&
    act(async () => {
      const r = await api(`admin/users/${u.id}`, { method: 'PATCH', body: { resetPassword: true } });
      reveal = { login: u.login, password: r.password };
    });
  const del = (u) => confirm(t('admin.confirmDeleteUser', { login: u.login })) && act(() => api(`admin/users/${u.id}`, { method: 'DELETE' }));
  const date = (ms) => (ms ? new Date(ms).toLocaleString() : '—');
</script>

{#if reveal}
  <div class="panel reveal">
    <p>{t('admin.tempPw', { login: reveal.login })}</p>
    <code>{reveal.password}</code>
    <button onclick={() => navigator.clipboard.writeText(reveal.password)}>📋</button>
    <button class="ghost" onclick={() => (reveal = null)}>✕</button>
  </div>
{/if}
{#if error}<p class="error">{error}</p>{/if}

<form class="panel add" onsubmit={create}>
  <label class="field grow"><span>{t('admin.newUser')}</span><input bind:value={login} placeholder="login" autocomplete="off" /></label>
  <label class="field">
    <span>{t('admin.role')}</span>
    <select bind:value={role}>{#each ROLES as r}<option value={r}>{r}</option>{/each}</select>
  </label>
  <button class="primary" disabled={!login.trim()}>{t('common.add')}</button>
  <p class="muted small">{t('admin.rolesHelp')}</p>
</form>

{#if users}
  <div class="panel tablewrap">
    <table>
      <thead>
        <tr><th>{t('admin.user')}</th><th>{t('admin.role')}</th><th>Guides</th><th>{t('admin.created')}</th><th>{t('admin.lastLogin')}</th><th></th></tr>
      </thead>
      <tbody>
        {#each users as u (u.id)}
          {@const me = u.id === auth.user.id}
          <tr>
            <td><UserBadge login={u.login} role={u.role} small /></td>
            <td>
              <select value={u.role} disabled={me} onchange={(e) => setRole(u, e.currentTarget.value)}>
                {#each ROLES as r}<option value={r}>{r}</option>{/each}
              </select>
            </td>
            <td class="num">{u.guides}</td>
            <td class="muted">{date(u.created)}</td>
            <td class="muted">{date(u.lastLogin)}</td>
            <td class="act">
              {#if !me}
                <button class="ghost" onclick={() => reset(u)} title={t('admin.resetPw')}>🔑</button>
                <button class="ghost" onclick={() => del(u)} title={t('common.delete')}>🗑</button>
              {/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{:else if !error}
  <p class="muted">{t('common.loading')}</p>
{/if}

<style>
  .add {
    display: flex;
    gap: 0.75rem;
    align-items: flex-end;
    flex-wrap: wrap;
    margin-bottom: 1rem;
  }
  .add p {
    flex-basis: 100%;
    margin: 0;
  }
  .grow {
    flex: 1;
    min-width: 180px;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  .small {
    font-size: 0.82rem;
  }
  .reveal {
    display: flex;
    gap: 0.6rem;
    align-items: center;
    flex-wrap: wrap;
    border-color: var(--accent);
    margin-bottom: 1rem;
  }
  .reveal p {
    margin: 0;
  }
  code {
    font-size: 1.05rem;
    padding: 0.2rem 0.5rem;
    background: var(--bg);
    border-radius: 6px;
    user-select: all;
  }
  .tablewrap {
    padding: 0;
    overflow: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.9rem;
  }
  th,
  td {
    padding: 0.4rem 0.7rem;
    border-bottom: 1px solid var(--border);
    text-align: left;
    white-space: nowrap;
  }
  th {
    color: var(--muted);
    font-weight: 500;
  }
  .num {
    text-align: right;
  }
  .act {
    text-align: right;
  }
</style>

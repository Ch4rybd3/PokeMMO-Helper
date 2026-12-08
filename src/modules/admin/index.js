export default {
  id: 'admin',
  path: '/admin',
  order: 99,
  icon: '👤',
  nameKey: 'admin.name',
  descKey: 'admin.desc',
  nav: false,
  load: () => import('./Admin.svelte'),
};

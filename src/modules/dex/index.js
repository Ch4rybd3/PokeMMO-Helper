export default {
  id: 'dex',
  path: '/dex',
  order: 0,
  icon: '📕',
  nameKey: 'dex.name',
  descKey: 'dex.desc',
  load: () => import('./Dex.svelte'),
};

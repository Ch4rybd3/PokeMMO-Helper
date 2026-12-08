export default {
  id: 'changelog',
  path: '/changelog',
  order: 8,
  nav: false,
  icon: '📰',
  nameKey: 'log.name',
  descKey: 'log.desc',
  load: () => import('./Changelog.svelte'),
};

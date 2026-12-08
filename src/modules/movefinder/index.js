export default {
  id: 'movefinder',
  path: '/movefinder',
  order: 4,
  icon: '🔎',
  nameKey: 'mf.name',
  descKey: 'mf.desc',
  load: () => import('./MoveFinder.svelte'),
};

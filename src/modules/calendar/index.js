export default {
  id: 'calendar',
  path: '/calendar',
  order: 7,
  icon: '📅',
  nameKey: 'cal.name',
  descKey: 'cal.desc',
  load: () => import('./Calendar.svelte'),
};

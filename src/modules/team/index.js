export default {
  id: 'team',
  path: '/team',
  order: 5,
  icon: '🛡️',
  nameKey: 'team.name',
  descKey: 'team.desc',
  load: () => import('./Team.svelte'),
};

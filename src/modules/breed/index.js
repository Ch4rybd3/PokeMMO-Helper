export default {
  id: 'breed',
  path: '/breed',
  order: 2,
  icon: '🥚',
  nameKey: 'breed.name',
  descKey: 'breed.desc',
  load: () => import('./Breed.svelte'),
};

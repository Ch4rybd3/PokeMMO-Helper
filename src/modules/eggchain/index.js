export default {
  id: 'eggchain',
  path: '/eggchain',
  order: 3,
  icon: '🧬',
  nameKey: 'egg.name',
  descKey: 'egg.desc',
  load: () => import('./EggChain.svelte'),
};

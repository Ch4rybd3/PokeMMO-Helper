export default {
  id: 'guide',
  path: '/guide',
  order: 6,
  icon: '📘',
  nameKey: 'guide.name',
  descKey: 'guide.desc',
  load: () => import('./Guide.svelte'),
};

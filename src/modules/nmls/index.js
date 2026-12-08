/** @type {import('../types').ModuleManifest} */
export default {
  id: 'nmls',
  path: '/nmls',
  order: 1,
  icon: '✨',
  nameKey: 'nmls.name',
  descKey: 'nmls.desc',
  load: () => import('./Nmls.svelte'),
};

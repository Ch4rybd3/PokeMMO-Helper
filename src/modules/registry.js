// Module registry — every folder in src/modules/* with an index.js manifest is a module.
// To add a module: create src/modules/<id>/index.js exporting a manifest (see nmls/index.js).
const manifests = import.meta.glob('./*/index.js', { eager: true, import: 'default' });

export const modules = Object.values(manifests)
  .filter((m) => !m.hidden)
  .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));

export const findModule = (path) => modules.find((m) => path === m.path || path.startsWith(m.path + '/'));

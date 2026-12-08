export interface ModuleManifest {
  /** unique id */
  id: string;
  /** hash route, e.g. '/nmls' (sub-routes '/nmls/...' also belong to the module) */
  path: string;
  /** menu order */
  order?: number;
  /** emoji or short text icon */
  icon: string;
  /** i18n keys (src/lib/i18n.svelte.js) */
  nameKey: string;
  descKey: string;
  /** lazy-loaded page component */
  load: () => Promise<{ default: any }>;
  hidden?: boolean;
}

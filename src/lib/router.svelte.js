// Minimal hash router: #/path?query  (GitHub Pages friendly)
function parse() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [p, q = ''] = raw.split('?');
  return { path: p || '/', query: Object.fromEntries(new URLSearchParams(q)) };
}

export const route = $state(parse());

window.addEventListener('hashchange', () => {
  const r = parse();
  route.path = r.path;
  route.query = r.query;
});

export function href(path, query = {}) {
  const q = new URLSearchParams(Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  const qs = q.toString();
  return `#${path}${qs ? '?' + qs : ''}`;
}

export function navigate(path, query = {}, replace = false) {
  const h = href(path, query);
  if (replace) history.replaceState(null, '', h);
  else history.pushState(null, '', h);
  const r = parse();
  route.path = r.path;
  route.query = r.query;
}

/** Update some query params of the current route without adding history entries. */
export function setQuery(patch) {
  navigate(route.path, { ...route.query, ...patch }, true);
}

// Global user settings, persisted in localStorage (per browser).
const KEY = 'pmh.settings.v1';

const defaults = () => ({
  lang: typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en',
  theme: 'dark',
  animated: true, // animated Showdown gifs, fallback to dump PNGs
  shiny: true, // show shiny sprites by default
  clockOffset: 0, // in-game minutes, to fine-tune the in-game clock
  costs: { brace: 10000, everstone: 5000, gender: 5000, base: 0, natured: 0 },
});

function load() {
  const d = defaults();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { ...d, ...s, costs: { ...d.costs, ...(s.costs || {}) } };
  } catch {
    return d;
  }
}

export const settings = $state(load());

$effect.root(() => {
  $effect(() => {
    const json = JSON.stringify(settings);
    try {
      localStorage.setItem(KEY, json);
    } catch {
      /* storage unavailable */
    }
  });
  $effect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.lang = settings.lang;
  });
});

export function resetCosts() {
  settings.costs = defaults().costs;
}

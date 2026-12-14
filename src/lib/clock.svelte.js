import { settings } from './settings.svelte.js';

// Seasons rotate every real month (UTC):
//   Spring: Jan, May, Sep · Summer: Feb, Jun, Oct · Autumn: Mar, Jul, Nov · Winter: Apr, Aug, Dec
export const SEASONS = ['SP', 'SU', 'AU', 'WI'];
export const seasonOf = (date) => SEASONS[date.getUTCMonth() % 4];

// In-game clock runs 4× faster than real time (one in-game day = 6 real hours).
//   Morning 04:00–10:59 · Day 11:00–20:59 · Night 21:00–03:59
// Assumed aligned on UTC; `settings.clockOffset` (in-game minutes) lets players fine-tune it.
export const TIMES = ['morning', 'day', 'night'];
export function gameMinutes(date, offset = 0) {
  const realMin = date.getTime() / 60000;
  return (((realMin * 4 + offset) % 1440) + 1440) % 1440;
}
export function timeIndex(min) {
  if (min >= 240 && min < 660) return 0;
  if (min >= 660 && min < 1260) return 1;
  return 2;
}
const PERIOD_START = [240, 660, 1260];

export const clock = $state({ now: new Date() });
setInterval(() => (clock.now = new Date()), 5000);

export function current() {
  const min = gameMinutes(clock.now, settings.clockOffset);
  const ti = timeIndex(min);
  // real minutes until next period
  const next = PERIOD_START[(ti + 1) % 3];
  const left = (((next - min) % 1440) + 1440) % 1440;
  const d = clock.now;
  const nextMonth = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
  return {
    season: seasonOf(d),
    nextSeason: SEASONS[(d.getUTCMonth() + 1) % 4],
    seasonEndsInDays: Math.ceil((nextMonth - d) / 86400000),
    time: TIMES[ti],
    timeIndex: ti,
    gameTime: `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(Math.floor(min % 60)).padStart(2, '0')}`,
    nextTimeInRealMin: Math.ceil(left / 4),
  };
}

/** Sorted season codes of an encounter set; all four (or ANY) collapse to ['ANY']. */
export function seasonList(set) {
  const s = [...set];
  if (s.includes('ANY') || SEASONS.every((x) => s.includes(x))) return ['ANY'];
  return SEASONS.filter((x) => s.includes(x));
}

/** Next `n` time-of-day changes from `date`: [{ time, at: Date }]. */
export function upcomingPeriods(date, offset = 0, n = 8) {
  const min = gameMinutes(date, offset);
  const out = [];
  for (let cycle = 0; out.length < n; cycle++) {
    for (let i = 0; i < 3 && out.length < n; i++) {
      const target = PERIOD_START[i] + cycle * 1440;
      const delta = target - min;
      if (delta <= 0) continue;
      out.push({ time: TIMES[i], at: new Date(date.getTime() + (delta / 4) * 60000) });
    }
  }
  return out.sort((a, b) => a.at - b.at).slice(0, n);
}

// Roaming legendaries rotate every real month (UTC), on a 3-month cycle:
//   Jan, Apr, Jul, Oct: Zapdos (Kanto) & Entei (Johto)
//   Feb, May, Aug, Nov: Moltres (Kanto) & Suicune (Johto)
//   Mar, Jun, Sep, Dec: Articuno (Kanto) & Raikou (Johto)
export const LEGENDARY_ROTATION = [
  { Kanto: 145, Johto: 244 },
  { Kanto: 146, Johto: 245 },
  { Kanto: 144, Johto: 243 },
];
/** Roaming legendaries of a 0-based UTC month: { Kanto: dexId, Johto: dexId }. */
export const legendariesOf = (month) => LEGENDARY_ROTATION[((month % 3) + 3) % 3];

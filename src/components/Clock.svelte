<script>
  import { current } from '../lib/clock.svelte.js';
  import { t } from '../lib/i18n.svelte.js';
  const ICON = { morning: '🌅', day: '☀️', night: '🌙' };
  const SICON = { SP: '🌸', SU: '🌞', AU: '🍂', WI: '❄️' };
  let c = $derived(current());
</script>

<div class="clock" title="{t('clock.next', { n: c.nextTimeInRealMin })} · {t('clock.seasonEnds', { s: t('season.' + c.season), n: c.seasonEndsInDays })}">
  <span>{SICON[c.season]} {t('season.' + c.season)}</span>
  <span class="sep"></span>
  <span>{ICON[c.time]} {t('time.' + c.time)} <small>{c.gameTime}</small></span>
</div>

<style>
  .clock {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.3rem 0.7rem;
    border-radius: 999px;
    background: var(--panel);
    border: 1px solid var(--border);
    font-size: 0.85rem;
    white-space: nowrap;
  }
  .sep {
    width: 1px;
    height: 1em;
    background: var(--border);
  }
  small {
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
</style>

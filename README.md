# PokeMMO Helper

Web toolbox for [PokeMMO](https://pokemmo.com) players — static site hosted on GitHub Pages.
Made by **Ch4rybd3**.

## Modules

| Module | What it does |
|---|---|
| ✨ **NoMoreLostShinies** | Reverse Pokédex: every encounter of a location (season & time of day aware), levels, rarity, hordes, held items, abilities and the **exact wild moveset** at that level, with dangerous moves/abilities/items flagged and counters suggested. Also "where to find X". |
| 🥚 **Poke-Breed** | Balanced breeding pyramid for N×31 (+ nature), incompressible costs (braces, everstones, gender selection), parents to gather, egg moves & compatible fathers. |
| 📘 **Poke-Guide** | Free-form team guides: Markdown rich text, any number of Pokepastes of any size, slot options / move alternatives, `[[wikilinks]]` with tooltips, Pokepaste import (text or pokepast.es link), share link, JSON / Pokepaste export. |

New modules: add a folder `src/modules/<id>/` with an `index.js` manifest (see `src/modules/types.d.ts`) — it is picked up automatically (menu, home page, routing).

## Updating the game data

Data comes from the official PokeMMO mod-tools dump. Only what the app needs is kept (~7 MB instead of ~166 MB).

**Locally**

```bash
npm install
npm run import-dump -- path/to/dump.zip      # or a dump folder; add --keep to keep the source
```

The importer writes `public/data/*.json` and `public/sprites/**`, records a changelog (new/removed encounters) shown on the home page, then deletes the source zip/folder.

**From GitHub only**: upload `dump.zip` at the root of the repo — the deploy workflow imports it, commits the clean data, removes the zip and redeploys.

## Development

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # → dist/
```

Stack: Svelte 5 + Vite, hash routing, everything stored client-side (localStorage). Animated sprites are loaded from Pokémon Showdown with the dump PNGs as fallback.

Editable game rules: risk lists in `src/lib/risks.js`, breeding defaults in `src/lib/settings.svelte.js`, season/time-of-day clock in `src/lib/clock.svelte.js`.

---
Fan-made tool, not affiliated with PokeMMO, Nintendo, Game Freak or The Pokémon Company.

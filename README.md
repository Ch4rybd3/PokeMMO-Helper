# PokeMMO Helper

Web toolbox for [PokeMMO](https://pokemmo.com) players — static site hosted on GitHub Pages.
Made by **Ch4rybd3**.

## Modules

| Module | What it does |
|---|---|
| 📕 **Pokédex** | Sortable/filterable list and full entries: stats, abilities, type defenses, evolution chain, learnsets (level/egg/tutor/TM), held items, wild locations. |
| ✨ **NoMoreLostShinies** | Reverse Pokédex: every encounter of a location (season & time of day aware), levels, rarity, hordes, held items, abilities and the **exact wild moveset**, with dangerous moves/abilities/items flagged and counters suggested. Also "where to find X". |
| 🥚 **Poke-Breed** | Balanced breeding pyramid for N×31 (+ nature), incompressible costs, parents to gather, egg moves & fathers. |
| 🧬 **Egg Move Chains** | Fathers able to pass an egg move, directly or through multi-step breeding chains. |
| 🔎 **Move Finder** | Up to 4 moves → every Pokémon able to learn them all, with how (level, egg, tutor, TM, pre-evolution) and egg-move constraints. |
| 🛡️ **Team Builder** | Teams with the same cards/editor as the guides, defensive matchup table and offensive coverage, export to Pokepaste or guide. |
| 📘 **Poke-Guide** | Free-form guides: Markdown rich text, unlimited Pokepastes of any size, slot options, `[[wikilinks]]`, import from text or pokepast.es. Published guides are visible to everyone; drafts stay in the browser. |
| 📅 **Seasons & Time** | Current season / time of day, upcoming periods, Pokémon arriving or leaving next season. |
| 📰 **Data changelog** | Encounter, species (stats, abilities, learnsets) and move changes between two dump imports. A banner shows the data version. |

Global search: **Ctrl+K** (or `/`). Light / dark theme toggle in the header.

## Accounts (OWNER)

Only the site owner has an account for now (`src/config.js` → `owners`). Log in from ⚙ Settings → *Admin login* with a GitHub **fine-grained token** limited to this repository with *Contents: Read and write*. Publishing a guide commits `public/guides/<id>.json` and `public/guides/index.json`; GitHub Pages redeploys in about a minute. The token is stored only in the browser.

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

# PokeMMO Helper

Web toolbox for [PokeMMO](https://pokemmo.com) players — self-hosted Node server (API + SQLite) with a Svelte front-end.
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

## Accounts

Accounts live in the server's SQLite database. Roles:

| Role | Can |
|---|---|
| `owner` | everything: manage users, upload a new `dump.zip`, edit/delete every guide. Shown with an **OWNER** tag. |
| `editor` | publish guides and edit their own (tag **EDITOR**). |
| `user` | player account, reserved for future features. |

Visitors use every tool without an account; their guide drafts and teams stay in their browser.
There is no public sign-up: the owner creates accounts in **My account → Users** (a temporary password is shown once).

Create the first owner account on the server (asks for the password, 10+ characters):

```bash
npm run user -- create Ch4rybd3 --role owner
# Docker:  docker compose exec app npm run user -- create Ch4rybd3 --role owner
```

Other commands: `npm run user -- list | passwd <login> | role <login> <role> | delete <login>`.

Security: scrypt password hashes, random session token in an HttpOnly/SameSite cookie (stored hashed, 30-day sliding expiry, `Secure` behind https), login throttling per IP, same-origin check on writes, strict CSP.

## Guides

Everyone can write guides locally (browser storage, share links, JSON export).
Owners/editors can **Publish** a draft (visible to everyone) or **Save privately** (stored on the server, visible only to them) and later update, unpublish or delete it.

## Updating the game data

Data comes from the official PokeMMO mod-tools dump. Only what the app needs is kept (~18 MB instead of ~166 MB).

- **From the site**: *My account → Game data* → upload `dump.zip`. The server imports it in the background (the site keeps serving the previous data), records the changelog and deletes the zip.
- **From the command line**: `npm run import-dump -- path/to/dump.zip [--keep] [--out <assets dir>]` (default output: `public/`).

## Running it

### Development

```bash
npm install
npm run user -- create <login> --role owner   # once, creates var/pmh.sqlite
npm run dev                                     # API on :8787 + Vite on http://localhost:5173
```

### Production (Docker, recommended)

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec app npm run user -- create Ch4rybd3 --role owner
```

The app listens on `127.0.0.1:8787`. Everything persistent (database + imported game data) is in the `pmh-data` volume (`/app/var`). Backup: `docker compose cp app:/app/var ./pmh-backup`.

**Cloudflare Tunnel**: create a tunnel in Cloudflare Zero Trust, add a public hostname (e.g. `pokemmo.example.com`) pointing to `http://app:8787`, put the token in `.env` (`TUNNEL_TOKEN=…`), keep `TRUST_PROXY=1`, then `docker compose --profile tunnel up -d`.

### Production without Docker

Node ≥ 22.13 (uses the built-in `node:sqlite`):

```bash
npm ci && npm run build
npm start          # env: PORT, DB_FILE, ASSETS_DIR, STATIC_DIR, TRUST_PROXY… (see server/config.mjs)
```

## Project layout

- `src/` — Svelte 5 front-end, hash routing. New modules: add `src/modules/<id>/index.js` (manifest, see `src/modules/types.d.ts`); it is picked up automatically.
- `server/` — dependency-free Node HTTP server: `index.mjs` (static + API), `routes.mjs` (REST API), `auth.mjs`, `db.mjs` (SQLite + migrations), `cli.mjs` (accounts).
- `scripts/import-dump.mjs` — dump importer.

Editable game rules: risk lists in `src/lib/risks.js`, breeding defaults in `src/lib/settings.svelte.js`, season/time-of-day clock in `src/lib/clock.svelte.js`.

---
Fan-made tool, not affiliated with PokeMMO, Nintendo, Game Freak or The Pokémon Company.

# PokeMMO Companion — Cahier des charges (brouillon v0.1)

> Webapp auto-hébergée (serveur Node + SQLite, derrière un tunnel Cloudflare), outil communautaire pour les joueurs de PokeMMO.
> Signature : **Ch4rybd3** (pied de page, coin bas).
> Statut : **brouillon à valider ensemble** — les points marqués ❓ attendent une décision.

---

## 1. Découverte du dump (`dump/`)

Le dump fait **166 Mo** au total, mais seule une petite partie est utile.

### 1.1 Inventaire

| Élément | Taille | Contenu | Verdict |
|---|---|---|---|
| `info/monsters.json` | 18 Mo | 720 entrées (Pokémon + formes alternatives) | ✅ **Cœur des données** |
| `info/skills.json` | 112 Ko | 559 attaques | ✅ Garder |
| `info/items.json` | 688 Ko | 3007 objets (nom, description, icône) | ✅ Garder (filtré) |
| `sprites/battlesprites/` | 12 Mo | `{id}-{front\|back}-{n\|s}.png` 96×96 (n = normal, s = shiny) + tables de scale | ✅ Garder **front n/s** (~6 Mo) |
| `sprites/monstericons/` | 12 Mo | `{id}-{frame}[-s].png` 36×36 (icônes de boîte) | ✅ Garder (frame 0, n/s) |
| `sprites/itemicons/` | 9,3 Mo | `{icon_id}.png` | ✅ Garder uniquement les icônes référencées |
| `sprites/overworldsprites/` | 97 Mo | 24 659 sprites de marche (followers) | ❌ Supprimer (option future) |
| `sprites/trainersprites/` | 2,3 Mo | 569 sprites dresseurs | ❌ Supprimer |
| `cries/` | 17 Mo | `{id}.wav` | ❌ Supprimer (option future : cri au survol) |
| `sounds/`, `info.xml` | — | README vide / méta | ❌ Supprimer |

### 1.2 Structure de `monsters.json`

Chaque entrée :

```
id, name, types[], stats{hp,attack,defense,speed,sp_attack,sp_defense},
abilities[3] (slot 1, slot 2, caché), egg_groups[], gender_ratio (0–255, 255 = asexué),
catch_rate, exp_type_name, height, weight, obtainable,
yields{exp, ev_*}, evolutions[{id,name,type,val}], forms[{form_id,id,name,is_costume,is_released}],
moves[{id,name,type,level?}], held_items[{id,name}], tiers[], locations[...]
```

**`moves[].type`** : `level`, `EGG`, `TUTOR`, `TM??` (CT/CS), `PREVO`, `EVOLVE`, `SPECIAL`, `EGG & ITEM`.

**`locations[]`** (33 405 apparitions, 501 lieux, 5 régions) :

```
region_id/region_name, location_id, location_name, location_name_full (ex. "Mt. Moon (B1F)"),
type, min_level, max_level, season, form,
rarity_morning / rarity_day / rarity_night, rarity_flags, is_horde_3x, is_horde_5x
```

- **Types de rencontre** : Grass, Dark Grass, Cave, Inside, Water, Old/Good/Super Rod, Fishing, Rocks (Éclate-Roc), Headbutt, Shadow, Dust Cloud, Sweet Scent (Doux Parfum/hordes), Honey Tree.
- **Saisons** : `Spring`, `Summer`, `Autumn`, `Winter`, `Any` → un même lieu a donc des tables différentes selon la saison.
- **Moment de la journée** : 3 colonnes (matin/jour/nuit) ; `--` = absent à ce moment.
- **Rareté** : pourcentage (`5%`…`100%`) ou `Lure`, `Special`.
- **`rarity_flags`** (bitmask déduit) : `32` Honey Tree · `64` Special · `256` Lure · `512` à confirmer (rare ?) · `1024` Horde ×5 · `2048` Sweet Scent.
- **Répartition** : Kanto 109 lieux, Johto 91, Hoenn 104, Sinnoh 115, Unova 82.

### 1.3 Manques et pièges identifiés

| Constat | Impact | Solution proposée |
|---|---|---|
| `held_items` **sans pourcentage** | On sait *quoi* mais pas *à quelle chance* | Afficher la liste ; % en override manuel si on les connaît |
| `skills.json` **sans description ni effet** (pas de recul, auto-KO…) | « Attaques dangereuses » non déductibles | Fichier `overrides/risky_moves.json` maintenu à la main (repris de l'ancien outil) |
| Talents : seulement `id` + `name` | Pas de description | Fichier override optionnel |
| `tiers` vaut toujours `Untiered` | Inutile | Ignoré (ou override manuel des tiers PvP) |
| Pas de table des types, natures, coûts d'élevage | Nécessaire pour Breed / Guide | Constantes codées en dur (`src/data/constants`) |
| Bugs de casse : `Diglett'S Cave` | Affichage | Normalisation au build |
| Doublons (`Overgrow` ×2, attaques répétées) | Affichage | Dédoublonnage au build |
| Entrées 650+ = formes (Deoxys, Rotom, Castform…) | Lier à l'espèce de base | Utiliser `forms[]` |
| `obtainable: false` (98 entrées) | Filtrage | Masquées par défaut |

### 1.4 Donnée calculable clé pour NoMoreLostShinies

Un Pokémon sauvage de niveau **L** connaît les **4 dernières attaques par niveau apprises ≤ L**.
→ On peut calculer *exactement* le moveset possible sur la plage `min_level…max_level` et signaler une attaque dangereuse seulement si elle est réellement présente (l'ancien outil affichait en violet les attaques « déjà remplacées »).

---

## 2. Pipeline de mise à jour des données

**Objectif** : déposer un `dump.zip` → l'app ne garde que ce qu'il faut, le reste est supprimé.

```
dump.zip ──► scripts/import-dump.mjs ──► public/data/*.json  (compact, découpé)
                                    └──► public/sprites/...   (filtré)
                                    └──► data/dump-meta.json  (date, hash, stats, diff vs précédent)
```

1. `npm run import-dump -- chemin/vers/dump.zip`
2. Extraction dans un dossier temporaire, validation du schéma (alerte si un champ change).
3. Transformation :
   - `pokedex.json` (léger : stats, types, talents, groupes d'œufs, évolutions, ratio de sexe)
   - `learnsets/{id}.json` ou un fichier unique compressé
   - `encounters/{region}.json` **indexé par lieu** (inverse du dump, qui est indexé par Pokémon)
   - `moves.json`, `items.json` (uniquement les objets référencés + ceux utiles à l'élevage)
4. Copie des seuls sprites utilisés, conversion **WebP** optionnelle, éventuellement en *spritesheet*.
5. Suppression du dossier temporaire et du zip. Le dossier `dump/` brut **n'est jamais commité** (`.gitignore`).
6. Génération d'un **changelog de données** (nouvelles apparitions, changements de saison, Pokémon ajoutés) — affichable dans l'app (« Quoi de neuf dans ce patch »).

**Automatisation (option)** : une GitHub Action qui, quand un `dump.zip` est poussé (ou uploadé en release), lance le script, commit les données propres et redéploie.

---

## 3. Architecture technique

| Choix | Proposition | Raison |
|---|---|---|
| Hébergement | GitHub Pages (100 % statique) | Gratuit, simple |
| Framework | ❓ **Vite + Svelte** (reco) ou Vite + React | Léger, rapide, bon pour beaucoup de tableaux |
| Routage | Hash router (`#/nmls/kanto/route-1`) | Compatible Pages, liens partageables |
| Stockage utilisateur | `localStorage` / IndexedDB | Pas de backend |
| Partage | Encodage compressé dans l'URL (lz-string) + export/import JSON | Partager un guide sans serveur |
| i18n | ❓ FR + EN (noms des données en anglais, comme le jeu) | Communauté majoritairement anglophone |
| Thème | Clair / sombre | — |
| PWA | Option : utilisable hors-ligne | Pratique en jeu |

### Système de modules

Chaque module = un dossier `src/modules/<nom>/` avec un manifeste :

```js
export default {
  id: 'nmls',
  name: 'NoMoreLostShinies',
  icon: '✨',
  route: '/nmls',
  description: '…',
  component: () => import('./NmlsPage.svelte'),   // chargé à la demande
  dataDeps: ['encounters', 'pokedex', 'moves'],   // données nécessaires
}
```

Le registre lit tous les manifestes → menu, routes et page d'accueil générés automatiquement. Ajouter un module = ajouter un dossier.

**Noyau partagé** : chargeur de données, recherche Pokémon/attaque/objet avec autocomplétion, composants (carte Pokémon, badge de type, sprite normal/shiny, tooltip attaque), réglages globaux, pied de page « by Ch4rybd3 ».

---

## 4. Modules V1

### 4.1 ✨ NoMoreLostShinies

Un « Pokédex inversé » : on choisit un lieu, on voit tout ce qu'on peut y croiser et les risques pour une capture de shiny.

**Sélection**
- Région → lieu (recherche floue, sous-zones type `(B1F)` groupées).
- Filtres : **saison** (auto-détectée ❓ si on connaît le calendrier de saisons PokeMMO), **moment** (matin/jour/nuit, auto selon l'heure du jeu ❓), **type de rencontre** (herbe, surf, canne, horde…).

**Tableau / cartes par Pokémon**
- Sprite normal + **shiny**, types, niveaux min–max, rareté (selon moment), horde ×3/×5, Lure/Special.
- Objets tenus possibles.
- Talents (mis en évidence si talent « gênant » : Intimidate, Trace, Shadow Tag, Arena Trap, Illusion…).
- **Moveset calculé** à son niveau, avec **attaques dangereuses** surlignées : auto-KO (Explosion, Selfdestruct, Memento, Final Gambit, Healing Wish), recul (Double-Edge, Brave Bird, Flare Blitz…), fuite (Teleport, Roar, Whirlwind), Perish Song, Destiny Bond, Transform, Struggle-bait, etc.
- **Objets dangereux** (Life Orb, Toxic/Flame Orb, Black Sludge…).
- **Recommandations** de contre-mesures (Damp, Magic Guard + Skill Swap, Imprison, Mean Look…), éditables.
- Stats utiles pour la capture : taux de capture, vitesse, et **probabilité de capture** estimée par Ball (option).

**Vue inverse** : chercher un Pokémon → tous ses lieux, triés par rareté / saison / moment (« où chasser X maintenant ? »).

### 4.2 🥚 Poke-Breed

Calcul des **coûts incompressibles** pour obtenir un Pokémon avec N IV parfaits (+ nature, + sexe, + talent caché, + egg moves).

**Entrées** : espèce cible, nombre de 31 voulus (1 à 6), stats ciblées, nature (Everstone) oui/non, sexe, talent caché, egg moves.

**Sorties**
- **Arbre d'élevage** visuel (pyramide) : combien de parents 1×31, 2×31… nécessaires.
- Nombre de Pokémon de base, de **Braces/Power items**, d'Everstones, de sélections de sexe.
- **Coût total en $** et détail ligne par ligne.
- Groupes d'œufs compatibles et suggestions de **partenaires** (notamment pour les egg moves : chaîne de parents).
- Liste de courses / checklist (✅ au fur et à mesure), sauvegardée localement.

**Constantes de jeu** (prix des Braces, sélection de sexe par ratio, etc.) : ❓ **à me fournir / valider** — elles ne sont pas dans le dump. Elles seront dans un fichier `constants/breeding.json` facilement modifiable, et ajustables dans l'UI (les prix GTL bougent).

### 4.3 📘 Poke-Guide

Éditeur libre de guides de team / stratégie.

- **Import Pokepaste** (format Showdown texte, ou URL pokepast.es ❓ CORS à vérifier) **et construction directe** dans le module (autocomplétion espèce, talent, objet, attaques légales via learnset, nature, EV/IV).
- **Pas limité à 6** : un « paste » peut contenir 1 à N Pokémon ; un guide peut contenir **plusieurs pastes**.
- **Options par slot** : variantes (« Slot 3 : Option A Choice Scarf / Option B Life Orb »), alternatives d'attaques (`Surf / Scald`), notes par Pokémon.
- **Texte riche** : titres, gras/italique, listes, citations, tableaux, couleurs, callouts, images, séparateurs.
- **Wikilinks** : `[[Garchomp]]`, `[[Team Rain#Pelipper]]`, `[[Earthquake]]` → ancres vers le paste / tooltip de l'attaque ou de l'objet.
- Calcul affiché : stats finales selon EV/IV/nature, couverture de types et faiblesses de l'équipe.
- **Export** : Pokepaste texte, lien partageable (URL compressée), JSON, impression / PDF, image.
- Sauvegarde locale, bibliothèque de guides, duplication, modèles.

### 4.4 🧩 Modules futurs (système extensible)

Voir la section 5.

---

## 5. Banque d'idées (modules & options)

### Modules
| # | Module | Idée |
|---|---|---|
| 1 | **Pokédex** | Fiches complètes : stats, learnset par méthode, lieux, évolutions, objets tenus, EV donnés |
| 2 | **EV Training Planner** | Quels lieux/hordes donnent quels EV (via `yields` + hordes ×5), nombre de combats nécessaires, Macho Brace/Power items |
| 3 | **Shiny Hunt Tracker** | Compteur de rencontres, phases, odds (charme, donator, hordes), historique, objectif |
| 4 | **Calendrier des saisons** | Saison actuelle, prochaine, « ce qui apparaît / disparaît ce mois-ci » |
| 5 | **Team Builder / Analyse de couverture** | Table des types, faiblesses, résistances, trous de couverture |
| 6 | **Calculateur de dégâts** | Formule gen 5 avec spécificités PokeMMO |
| 7 | **Egg Move Chain Finder** | Trouver la chaîne de parents pour transmettre une egg move |
| 8 | **Move Tutor / CT finder** | Quel Pokémon apprend quoi, où et à quel prix |
| 9 | **Catch Calculator** | Probabilité de capture par Ball, statut, PV restants |
| 10 | **Item Finder** | Objets tenus par les sauvages → où les « voler » (Thief/Covet), drop rates |
| 11 | **Money / Farming** | Spots de farm (Pickup, Payday, Amulet Coin), estimation $/h |
| 12 | **GTL Price Notes** | Suivi manuel des prix (local) pour alimenter les coûts de Breed |
| 13 | **Data Changelog** | Diff entre deux dumps (nouvelles apparitions, changements de saisons) |
| 14 | **Alpha / Événements** | Pokémon d'événement, costumes (`is_costume`) |
| 15 | **Leveling route** | Meilleurs spots d'XP selon le niveau |
| 16 | **Overlay compagnon** | Version compacte « always on top » / PWA pour jouer à côté |

### Options transverses
- Recherche globale (Ctrl+K) sur Pokémon, attaques, objets, lieux, guides.
- Favoris / épinglés.
- Thème clair/sombre, densité compacte, taille des sprites.
- Langue FR/EN.
- Mode hors-ligne (PWA).
- Export/Import global des données locales (sauvegarde).
- Bandeau « version des données : dump du JJ/MM/AAAA ».
- Accessibilité (contraste, clavier).
- Raccourcis clavier.

---

## 6. Livrable V1 (proposition de périmètre)

1. Script `import-dump` + données propres + `.gitignore` du dump brut.
2. Squelette d'app, système de modules, pied de page **Ch4rybd3**, thème sombre/clair.
3. **NoMoreLostShinies** complet (lieu → tableau, saisons, moments, moveset calculé, risques, recommandations, vue inverse).
4. **Poke-Breed** : calcul d'arbre + coûts avec constantes éditables.
5. **Poke-Guide** : import/export Pokepaste, construction, multi-pastes, texte riche, wikilinks, sauvegarde locale + lien partageable.
6. Déploiement GitHub Pages via GitHub Action.

---

## 7. Décisions validées ✅

- **Framework** : Svelte + Vite.
- **Langue** : EN (défaut) + FR, interface traduisible.
- **Constantes d'élevage** : valeurs par défaut marquées « à vérifier », éditables dans l'UI et dans `constants/breeding.json`.
- **Risques NMLS** : reprise de `risky_moves`, `risky_items`, `boring_abilities` et `recommendation` de l'ancien outil, puis on complète.

- **Repo** : `Ch4rybd3/PokeMMO-Helper`, déployé via GitHub Actions → GitHub Pages.
- **Saisons** : cycle mensuel (UTC) — Printemps jan/mai/sep · Été fév/juin/oct · Automne mars/juil/nov · Hiver avr/août/déc.
- **Moments** : Matin 04:00–10:59, Jour 11:00–20:59, Nuit 21:00–03:59 (en jeu, horloge 4× ; alignement UTC supposé, décalage réglable).
- **Sprites** : GIF animés (Showdown gen5) avec repli sur les PNG du dump.
- **Cris** : supprimés.
- **Coûts d'élevage** : sexe 5 000 $, brace 10 000 $, Pierre Stase ~5 000 $ (modifiables).

## 8. État V1 (livrée)

- [x] `npm run import-dump -- dump.zip` (+ import automatique d'un `dump.zip` poussé sur GitHub)
- [x] Socle Svelte : modules auto-découverts, EN/FR, thème clair/sombre, horloge saison/moment, réglages, footer Ch4rybd3
- [x] NoMoreLostShinies : par lieu / par Pokémon, filtres saison/moment/méthode, moveset sauvage exact, risques + parades
- [x] Poke-Breed : pyramide équilibrée, coûts incompressibles, parents à réunir, capacités Œuf et pères
- [x] Poke-Guide : blocs texte (Markdown + barre d'outils) et Pokepastes illimités, options/alternatives, wikilinks, import texte/pokepast.es, lien de partage, export

## 9. V2 (livrée)

- [x] Pokédex (liste triable + fiches complètes)
- [x] Team Builder + analyse de couverture (composants partagés avec Poke-Guide)
- [x] Move Finder (4 slots, méthodes d'apprentissage, contraintes capacités Œuf)
- [x] Egg Move Chain Finder (chaînes multi-étapes)
- [x] Calendrier saisons / heures + Pokémon qui arrivent / partent
- [x] Changelog des données détaillé (rencontres, équilibrages, attaques) + bandeau de version
- [x] Recherche globale Ctrl+K, bascule clair/sombre
- [x] Comptes : OWNER via token GitHub, guides publiés (commit dans le repo), brouillons locaux pour tous
- Abandonné : EV Training Planner (déjà couvert en jeu, spots saisonniers)
- Plus tard : comptes joueurs (migration vers serveur perso + tunnel Cloudflare)

## 10. À vérifier / prochaines étapes

- Alignement exact de l'horloge en jeu (réglage de décalage dispo en attendant).
- Signification du `rarity_flags = 512`.
- Pourcentages des objets tenus (absents du dump).
- Modules de la banque d'idées (section 5).

## 10. V3 — auto-hébergement (livrée)

GitHub Pages abandonné : le projet tourne sur un serveur personnel (Docker + tunnel Cloudflare, nom de domaine perso).

- [x] Serveur Node sans dépendance (`server/`) : API REST + fichiers statiques + données du jeu.
- [x] Base SQLite (`node:sqlite`) avec migrations : utilisateurs, sessions, guides.
- [x] Comptes identifiant / mot de passe (scrypt), cookie de session HttpOnly, limitation des tentatives, rôles `owner` / `editor` / `user`, tag OWNER / EDITOR.
- [x] Pas d'inscription publique : l'owner crée les comptes (mot de passe temporaire affiché une fois) ; premier owner via `npm run user`.
- [x] Guides stockés sur le serveur : publier, enregistrer en privé, mettre à jour, dépublier, supprimer. Les brouillons des visiteurs restent locaux.
- [x] Page « Mon compte » : changement de mot de passe ; pour l'owner, gestion des utilisateurs et import d'un `dump.zip` depuis le navigateur (import en arrière-plan, bascule atomique des données).
- [x] Dockerfile + docker-compose (volume persistant, service `cloudflared` optionnel).

Pistes suivantes : comptes joueurs (inscription sur invitation), équipes et brouillons synchronisés entre appareils, commentaires/likes sur les guides, sauvegardes automatiques de la base.

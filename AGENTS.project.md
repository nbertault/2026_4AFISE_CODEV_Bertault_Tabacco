# Construction du projet

## Stack

- React 19 + TypeScript strict, build Vite.
- Carte : Leaflet piloté directement, **pas** de `react-leaflet`.
- Vue de rue : diorama SVG en projection axonométrique, **pas** de WebGL ni de three.js.
- Service : `nginx:alpine`, image multi-stage ; `docker compose up` doit suffire.
- Tests : Vitest. Lint : ESLint. Format : Prettier.

## Contraintes hors ligne — non négociables

L'application doit fonctionner sans aucun accès Internet (soutenance hors ligne) :

- aucune tuile de fond de carte, aucun appel à une API au runtime ;
- aucune police externe : pile de polices système (`system-ui`, `ui-monospace`), ou
  `.woff2` versionnés si une police spécifique est retenue ;
- aucun CSS/JS depuis un CDN : tout vient de `node_modules`, bundlé par Vite ;
- le GeoJSON des arrondissements est versionné dans `src/data/` ; l'API OpenData Paris
  ne sert qu'au développement, via `npm run data:zones`.

Vérification : onglet Réseau du navigateur, zéro requête hors `localhost`.

## Arborescence

```
Dockerfile  docker-compose.yml  docker/nginx.conf
tools/fetch-zones.mjs
docs/agents/{bertault,harber}.md  .opencode/agents/bertault/
Milestones/{README.md,decisions-transverses.md,v1.*.md}
src/{main.tsx,App.tsx}
src/components/{ParisMap,ZonePanel,ZoneList,Legend,StatsBar,GameClock,SettingsPanel}.tsx
src/game/{balance,clock,stats,state,preferences,random,tension}.ts, src/game/{useGameClock,useGameTension,useSettings}.ts
src/scene/{prng,projection,grid,street,render}.ts, src/scene/{StreetScene,StreetView}.tsx
src/data/{arrondissements.geojson,zones.ts,streetNames.ts}
src/styles/
rapport/{README.md,contenu.json,rapport-projet.pdf,rapport-projet.docx}
rapport/_gabarit/{charte,generer,verifier}.py, rapport/_gabarit/logos/
```

L'historique des décisions, version par version, vit dans **`Milestones/`** :
une fiche par milestone, plus les règles transverses. Une décision qui n'a pas de
trace dans une issue ou une pull request n'y entre pas, ou y entre signalée comme
reconstituée.

## Vue de rue

Une zone dont la tension atteint 2 (« Tension » ou « Critique ») peut être ouverte
en double-clic : on passe d'un aplat vu du dessus à un diorama 3/4.

- Rendu : SVG, projection orthographique inclinée, faces extrudées triées en
  profondeur. Aucune dépendance, aucun shader, aucune requête.
- Géométrie : **procédurale**, semée par `c_ar`, donc reproductible et identique à
  chaque chargement. Les noms de rue sont réels (`src/data/streetNames.ts`) ; les
  façades, elles, ne correspondent à aucun cadastre.
- Pourquoi pas de vraies empreintes : les données de bâtiments pèsent plusieurs
  mégaoctets par arrondissement. Le décor stylisé tient en quelques kilo-octets et
  se prête mieux aux futures unités dessinées dessus.
- Toute la géométrie vit en mètres dans `src/scene` : les tests vérifient le
  déterminisme, l'absence de chevauchement de parcelles et l'ordre de profondeur.
- Le double-clic étant pris, `doubleClickZoom` est désactivé sur la carte ; le zoom
  reste accessible par molette, boutons et clavier.
- La vue de rue est doublée d'un bouton dans le panneau de zone : le geste souris
  ne doit pas être le seul chemin.
- Une zone chaude s'y intervient : la vue de rue est le **seul foyer** des
  manifestations — choix de la part du budget, quadrillage posé sur la chaussée
  (`src/scene/grid.ts`), déroulement à temps interne, bilan. Le panneau de zone
  n'expose qu'une seule action (« Descendre dans la rue ») ; il n'existe pas de
  vue d'intervention séparée.
- « Remonter » (ou Échap) pendant une intervention non terminée vaut abandon :
  la part engagée est perdue, la tension ne bouge pas.

## Données

- Source : `opendata.paris.fr`, dataset `arrondissements` (Ville de Paris,
  Direction de l'Urbanisme).
- Champs utiles : `c_ar` (1–20), `l_ar`, `l_aroff`, `surface`, `geom_x_y`.
- `c_ar` est l'identifiant stable de zone : il sert de clé partout (état de jeu,
  manifestations, unités).
- Licence **ODbL** : attribution visible dans l'interface et dans le README ; toute
  base dérivée reste ODbL.
- Le fichier est petit (~200 KB, 20 polygones) : le versionner, ne jamais le charger
  depuis le réseau au runtime.

## Conventions

- TypeScript `strict` ; pas de `any` implicite, pas de `@ts-ignore` sans justification.
- Un fichier par composant, `PascalCase.tsx` ; la logique métier vit dans `src/data`
  ou `src/game`, jamais dans le JSX.
- Commits conventionnels : `feat:`, `fix:`, `chore:`, `docs:`, `test:`.
- Aucun `console.log` laissé dans le code livré.
- Aucune valeur magique de zoom ou de coordonnée : la carte se cale sur la bbox réelle.
- Accessibilité : tout ce qui est cliquable sur la carte existe aussi au clavier.

## Qualité — avant chaque push

```powershell
npm run build
npm run lint
npm run test
```

Un build rouge ne se pousse pas. Une fonctionnalité visible se vérifie dans le
navigateur avant l'ouverture de la PR : console propre, rendu correct au
redimensionnement.

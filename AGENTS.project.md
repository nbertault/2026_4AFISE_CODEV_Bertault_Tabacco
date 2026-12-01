# Construction du projet

## Stack

- React 19 + TypeScript strict, build Vite.
- Carte : Leaflet piloté directement, **pas** de `react-leaflet`.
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
Dockerfile  docker-compose.yml  nginx.conf
scripts/fetch-zones.mjs
src/{main.tsx,App.tsx}
src/components/{ParisMap,ZonePanel,ZoneList,Legend}.tsx
src/data/{arrondissements.geojson,zones.ts}
src/styles/
```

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

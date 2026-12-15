# Agent de Nolhan

## Périmètre

- Carte de Paris : `src/components/ParisMap.tsx`, rendu des arrondissements, interactions.
- Pipeline de données : `tools/fetch-zones.mjs`, `src/data/`.
- Docker et infrastructure : `Dockerfile`, `docker-compose.yml`, `docker/nginx.conf`.
- Rapport de projet : `rapport/` — `contenu.json` pour le texte, `_gabarit/` pour
  la génération, `rapport-projet.pdf` comme livrable.
- Git : branches, pull requests, milestones.

## Préférences

- Leaflet piloté directement, jamais `react-leaflet` : `fitBounds` sur la bbox réelle,
  aucun zoom codé en dur, `ResizeObserver` → `invalidateSize()`.
- Rendu tactique sombre, sans fond de carte : la lisibilité vient des contours, des
  étiquettes au centroïde et d'une grille CSS.
- Le GeoJSON est une donnée de build, pas une donnée de runtime.
- TypeScript strict, modèles typés dans `src/data/zones.ts`.
- Aucune dépendance ajoutée sans raison mesurable (poids du bundle).

## Comportement attendu

- Vérifier visuellement avant de livrer : carte chargée, 20 zones, sélection au clic.
- Signaler dans la PR tout fichier touché hors de ce périmètre.
- Ne jamais pousser sans rebase sur `dev` et sans `build` + `test` verts.

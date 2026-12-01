# 2026_4AFISE_CODEV_Bertault_Tabacco

Projet CoDevIA — ENSIM S7.

Serious game orienté **sécurité publique et maintien de l'ordre**, distribué sous
forme de **webapp dockerisée**. La carte de Paris est le plateau de jeu : les
20 arrondissements sont des zones potentielles de manifestation.

## État du projet

**v1.0.0 — socle + carte tactique de Paris.** La carte s'affiche, les 20
arrondissements sont survolables et sélectionnables, au clic comme au clavier.
Aucune mécanique de jeu n'est encore implémentée : les niveaux de tension sont
à zéro.

## Où vit le code

`main` contient la documentation et les conventions du projet. L'application
(code, `Dockerfile`, tests) vit sur `dev` et sur les branches de travail qui en
dérivent.

## Stack

- React 19 + TypeScript strict, build Vite
- Leaflet, piloté directement (pas de wrapper React)
- nginx:alpine en multi-stage, servie par Docker Compose
- Vitest pour les tests, ESLint pour le lint

## Fonctionne hors ligne

L'application ne fait **aucune requête réseau externe** : pas de tuiles de fond de
carte, pas de CDN, pas de police distante. Le GeoJSON des arrondissements est
versionné dans `src/data/arrondissements.geojson`.

L'API OpenData Paris n'est contactée qu'en développement, pour régénérer ce
fichier :

```powershell
npm run data:zones
```

## Lancer avec Docker

```powershell
docker compose up --build
```

Puis <http://localhost:8080>.

## Développement local

Node 22 ou plus récent est requis.

```powershell
npm install
npm run dev        # http://localhost:5173
npm run build      # vérification TypeScript + bundle de production
npm run lint
npm run test
```

## Données

Arrondissements de Paris — [opendata.paris.fr](https://opendata.paris.fr),
Ville de Paris, Direction de l'Urbanisme.
Licence **ODbL** (Open Database License) : attribution obligatoire, toute base
dérivée reste sous ODbL. L'attribution est affichée dans l'interface.

## Branches

| Branche | Rôle |
| --- | --- |
| `main` | Versions livrées. Protégée : merge uniquement par pull request. |
| `dev` | Intégration. Les changements arrivent ici en premier. |

Les conventions de travail sont dans `AGENTS.md`, `AGENTS.project.md` et
`agents/<nom>.md`.

## Contributeurs

- [@nbertault](https://github.com/nbertault)
- [@HARBER-25](https://github.com/HARBER-25)

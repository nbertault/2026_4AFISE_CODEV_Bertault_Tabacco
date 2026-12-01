# 2026_4AFISE_CODEV_Bertault_Tabacco

Projet CoDevIA — ENSIM S7.

Serious game orienté **sécurité publique et maintien de l'ordre**, distribué sous
forme de **webapp dockerisée**. La carte de Paris est le plateau de jeu : les
20 arrondissements sont des zones potentielles de manifestation.

## État du projet

**v1.1.0 — socle, carte tactique et vue de rue.** La carte s'affiche, les 20
arrondissements sont survolables et sélectionnables, au clic comme au clavier.
Une zone en tension s'ouvre en double-clic sur un diorama de rue en vue 3/4.

## Vue de rue

Une zone dont la tension atteint **Tension** ou **Critique** s'ouvre d'un
double-clic, ou par le bouton « Descendre dans la rue » du panneau. La caméra
bascule d'une quasi vue du dessus vers une projection axonométrique à 38°
d'élévation : les bâtiments sont des volumes extrudés, pas une image.

Le décor est **généré procéduralement** à partir de l'arrondissement, donc
identique à chaque chargement. Les noms de rue sont réels, la géométrie ne l'est
pas : c'est un décor de jeu, pas un relevé cadastral. La vue se tourne en
glissant horizontalement, `Échap` ou « Remonter » revient à la carte.

Le rendu est du SVG calculé à la main : aucune dépendance, aucun WebGL, aucune
requête réseau, quelques dizaines de kilo-octets.

### Voir la fonctionnalité maintenant

La mécanique de tension n'existe pas encore. Pour la démonstration, l'URL accepte
des paramètres temporaires :

```
?tension=3              toutes les zones en critique
?tension=3&zone=11      seulement le 11e arrondissement
?dev=1                  affiche le bandeau de réglage en pied de page
```

```powershell
# exemple
http://localhost:8080/?tension=3&dev=1
```

À supprimer dès que la boucle de jeu gère réellement la tension
(`src/dev/tension.ts` est le seul point à retirer).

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

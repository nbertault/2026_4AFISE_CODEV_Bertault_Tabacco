# 2026_4AFISE_CODEV_Bertault_Tabacco

Projet CoDevIA — ENSIM S7.

Serious game orienté **sécurité publique et maintien de l'ordre**, distribué sous
forme de **webapp dockerisée**. La carte de Paris est le plateau de jeu : les
20 arrondissements sont des zones potentielles de manifestation.

## État du projet

**v1.1.0 — tension et temps.** La carte, la sélection clavier et la vue de rue
sont déjà en place avant cette version. La tension des arrondissements n'est plus
une valeur figée : elle dérive du temps de jeu, selon les statistiques du joueur.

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

## Tension et temps

La tension des 20 arrondissements n'est pas une valeur figée : elle **dérive du
temps de jeu**. L'horloge avance de trente minutes par pas, et à chaque pas
chaque zone peut monter ou descendre d'un cran, du calme au critique. La barre
supérieure affiche l'heure, permet la pause et l'avance manuelle d'une heure.

Les probabilités ne dépendent que de **la confiance** :

| Confiance | Montée par pas | Descente par pas |
| --- | --- | --- |
| 0 | 18 % | 4 % |
| 50 | 12 % | 8 % |
| 100 | 6 % | 12 % |

Les **effectifs** n'entrent pas dans l'équation : c'est la réserve que les
actions engageront plus tard. Le **renseignement** non plus : il règle seulement
l'avance avec laquelle une zone annonce son prochain changement. À 25, trois pas
d'avance (1 h 30 de jeu) ; à 100, dix pas (5 h).

Une zone annoncée **clignote** sur la carte et porte une pastille dans la liste ;
la légende en donne le sens. Sans animation — `prefers-reduced-motion` ou la
préférence « Réduire les animations » —, le clignotement cède la place à un trait
plein plus épais, pour que l'information subsiste.

Rien n'est accumulé : la tension se recalcule depuis zéro à chaque rendu, sur un
tirage à graine fixe. Une même partie se rejoue donc à l'identique, et une pause
de l'horloge fige la carte. Il n'y a plus de paramètre d'URL pour forcer un
niveau.

### Régler l'équilibrage

Toutes les valeurs de jeu sont réunies dans **`src/game/balance.ts`** : valeurs de
départ, bornes, probabilités, avance maximale, graine, pas de simulation et heure
de départ. Les modules de `src/game/` les lisent, les tests en dérivent leurs
bornes : aucun de ces nombres n'est recopié ailleurs. Modifier ce fichier est un
réglage, pas une règle — il ne demande pas de rouvrir un milestone. Si un test
casse après une modification, c'est que la nouvelle valeur sort des invariants
documentés dans le fichier.

## Paramètres

Un bouton **« Paramètres »** dans la barre supérieure ouvre un tiroir latéral. Ce
n'est pas une modale : la carte et l'horloge restent visibles derrière, la
tabulation peut sortir du panneau, et un clic hors du tiroir le referme (comme
`Échap` ou le bouton « Fermer »). À l'ouverture, le focus passe au premier
réglage ; après `Échap` ou « Fermer », il revient au bouton.

Le panneau ne règle **que des préférences d'usage**. Aucune statistique n'y est
exposée : `effectifs`, `confiance` et `renseignement` restent des valeurs de jeu,
jamais des réglages.

| Préférence | Valeurs | Défaut |
| --- | --- | --- |
| Taille du texte | normal, grand | normal |
| Thème | clair, sombre, système | système |
| Contraste élevé | oui, non | non |
| Réduire les animations | oui, non | non |
| Vitesse de l'horloge | lent, normal, rapide | normal |
| Démarrer en pause | oui, non | non |
| Étiquettes sur la carte | oui, non | oui |
| Statistiques | complet, barre seule, chiffre seul | complet |

Les choix sont enregistrés dans le navigateur sous la clé
`tabacco.preferences.v1` et relus au démarrage. Un stockage absent, corrompu ou
écrit dans une autre version retombe silencieusement sur les défauts : une
préférence ne peut pas empêcher le jeu de démarrer. Le thème « système » suit
`prefers-color-scheme` en CSS, sans écouteur JavaScript.

Le modèle vit dans `src/game/preferences.ts` (types, défauts, validation) et le
stockage dans `src/game/useSettings.ts`. Chaque effet est livré avec son réglage,
sur sa propre branche.

## Rapport de projet

Le rapport rendu pour la consigne vit dans **`rapport/`** : `rapport-projet.pdf`
est le livrable, `rapport-projet.docx` la source modifiable, et `contenu.json`
le texte, seul fichier à éditer. La mise en page se régénère par
`py rapport/_gabarit/generer.py`, qui construit le DOCX, relève la pagination
réelle, refait le sommaire en deux passes puis vérifie le PDF. Le mode d'emploi
complet est dans `rapport/README.md`.

## Historique des versions

Les décisions prises version par version sont dans **`Milestones/`** : une fiche
par milestone (v1.0.0 à v1.3.0), avec la chronologie des branches, les décisions
structurantes et leur trace, les alternatives écartées et les points restés
ouverts. Les règles qui ne dépendent d'aucune version — rôle des branches,
nommage, permissions des agents, licence — sont dans
`Milestones/decisions-transverses.md`.

## Où vit le code

`main` ne bouge qu'à une release, par pull request depuis `dev` ; les deux
branches partagent le même arbre, et les branches de travail dérivent de `dev`.
La simulation — horloge, statistiques, tension — vit dans `src/game/`, en
fonctions pures testées sans navigateur ; les composants ne font que l'afficher.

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
`docs/agents/<nom>.md`.

## Contributeurs

- [@nbertault](https://github.com/nbertault)
- [@HARBER-25](https://github.com/HARBER-25)

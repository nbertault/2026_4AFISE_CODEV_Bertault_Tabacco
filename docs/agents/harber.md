# Agent de Harber

> Ce fichier est à compléter par Harber. Les sections marquées « à définir » sont
> vides volontairement : son IA ne doit pas inventer un périmètre.

## Périmètre

- Design des personnages et de leurs props : `agent/HARBER/art/`,
  `agent/HARBER/docs/`, `agent/HARBER/README.md`.
- Animation des personnages : états, transitions et comportements selon la
  situation, dans `agent/HARBER/art/` et `agent/HARBER/docs/`, via l'agent
  `harber/animator`.
- Données de design (unités, armes, escalade) : `agent/HARBER/data/`, en lecture
  seule pour les agents de génération d'assets.
- Git : branches, commits, conflits, PR vers `dev` et milestones, via l'agent
  `harber/committer`.
- Hors périmètre : `src/` (dont `src/components/ParisMap.tsx` et `src/data/`),
  `Dockerfile`, `docker-compose.yml`, `nginx.conf` — ce sont les fichiers de
  Nolhan (voir `agents/bertault.md`). Aucun asset n'est branché dans un composant
  tant que la phase d'intégration n'est pas ouverte.

## Préférences techniques

- Rendu **cartoon 2D chunky** : contour `#14161B` 3 px, cel-shading 2 tons,
  proportions tête ≈ 40 %, silhouette lisible en noir pur à 64 px.
- Un seul accent saturé par personnage, jamais partagé ; la palette de
  `agent/HARBER/docs/art-direction.md` §2 est fermée, on n'en invente pas.
- SVG écrits à la main, `256 × 256`, pieds en `(128, 256)`, regard vers la gauche,
  calques `fx / prop / tete / corps`.
- Animation : feuilles `idle` 8, `spawn` 6, `attaque` 6, `touche` 2, `mort` 8 et
  courbes de `art-direction.md` §5 ; comportement déterministe par situation,
  tout ajout non acté marqué `[proposé]`.
- Zéro dépendance ajoutée, zéro requête réseau, zéro asset distant : les outils
  sont locaux (`powershell`), les fichiers sont versionnés.
- Les scripts PowerShell restent en ASCII pur (PowerShell 5.1 lit les `.ps1` en
  ANSI et casse les accents).
- `agent/HARBER/docs/stats.md` est généré par `tools/Show-Stats.ps1` : jamais
  édité à la main.

## Milestone courant

- **`design`** — milestone [#3](https://github.com/nbertault/2026_4AFISE_CODEV_Bertault_Tabacco/milestone/3), décision du 08/12/2026 : pour le moment, toute PR et toute issue
  ouvertes par Harber y sont rattachées (`gh pr create --base dev --milestone
  "design"`).
- Exception temporaire à la règle « un milestone = une version » d'`AGENTS.md` ;
  elle se lève sur décision d'équipe, et le prochain milestone versionné sera
  `v1.3.0`.

## Règles de collaboration

- Lire `AGENTS.md` et `AGENTS.project.md` avant toute intervention.
- Tout milestone créé porte `v1.x.0 - <sujet>` ; jamais de titre sans version.
  Toute issue rattachée à un milestone reprend le même préfixe.
- Ne pas modifier `src/components/ParisMap.tsx`, `src/data/` ni les fichiers Docker
  sans prévenir : ce sont les fichiers de Nolhan (voir `docs/agents/bertault.md`).
- Toute intervention hors périmètre se justifie dans la description de la PR.
- Avant de pousser : `git fetch origin`, `git pull --rebase origin dev`, puis
  `npm run build && npm run test`. Jamais de branche divergente non vérifiée.
- Indiquer dans la PR ce qui a été testé, et comment.

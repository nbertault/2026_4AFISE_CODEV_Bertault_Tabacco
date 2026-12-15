# Agent de Harber

> Ce fichier est à compléter par Harber. Les sections marquées « à définir » sont
> vides volontairement : son IA ne doit pas inventer un périmètre.

## Périmètre

<!-- Composants, dossiers ou fonctionnalités dont l'IA de Harber a la charge. -->
- _à définir_

## Préférences techniques

<!-- Outils, conventions ou contraintes que Harber veut imposer à son IA. -->
- _à définir_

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

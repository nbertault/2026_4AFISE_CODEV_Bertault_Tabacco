# 2026_4AFISE_CODEV_Bertault_Tabacco

Serious game dockerisé consacré à la sécurité publique et au maintien de l'ordre
(projet CoDevIA, ENSIM S7). Webapp React + Vite + TypeScript servie par nginx.

GitHub: nbertault/2026_4AFISE_CODEV_Bertault_Tabacco (public).

## Avant de coder

Lis dans cet ordre :

1. `AGENTS.project.md` — stack, arborescence, conventions, données, qualité.
2. `agents/<ton-nom>.md` — ton périmètre et tes préférences (`bertault` ou `harber`).

## Versions et milestones

- Le majeur est figé à `1` : `v1.0.0`, `v1.1.0`, `v1.2.0`… Jamais de `v2.x` sans
  décision explicite de l'équipe.
- Un milestone = une version = exactement une issue de périmètre qui dit ce que
  « livrer » signifie.
- Un milestone ne se ferme que lorsque toutes ses issues sont closes.
- Les noms et le découpage des milestones sont décidés par l'équipe, pas par un agent.

## Branches

- Format imposé : `feat|fix|chore|docs/<slug-minuscule>`. Exemple : `feat/carte-paris`.
  Les scripts `git-feature` refusent tout autre préfixe.
- `main` contient **la gestion de projet uniquement** : consignes agents, README,
  conventions, décisions. Aucun code applicatif, aucun fichier de build.
- `dev` est la branche d'intégration et contient le code du jeu.
- Une branche de travail dérive toujours d'un `dev` à jour ; une branche = une préoccupation.
- Jamais de commit direct sur `dev` ou `main`, jamais de force-push.
- `main` est protégée : merge uniquement par pull request, aucune approbation
  obligatoire, force-push et suppression interdits.

## Intégration — obligatoire avant tout push

```powershell
git fetch origin
git pull --rebase origin dev
npm run build && npm run test
```

Les conflits se résolvent localement, dans la branche, avant le push. Une branche
divergente, non rebasée ou non vérifiée ne se pousse pas. Même exigence pour le
passage `dev` → `main`.

## Collaboration

- Trois personnes : Nolhan, Harber, et le professeur (`manumoi`) qui évalue en lecture seule.
- Ne pas réécrire le travail d'un autre sans le signaler dans la pull request.
- Toucher un fichier hors de son périmètre (voir `agents/<nom>.md`) se justifie dans
  la description de la PR.
- Une PR indique ce qui a été vérifié, pas seulement ce qui a été fait.

## Licence

Code du projet : usage académique, dépôt public. Les données d'arrondissements sont
sous **ODbL** (Ville de Paris) : attribution obligatoire dans l'interface et le README,
et toute base dérivée reste sous ODbL.

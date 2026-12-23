# 2026_4AFISE_CODEV_Bertault_Tabacco

Serious game dockerisé consacré à la sécurité publique et au maintien de l'ordre
(projet CoDevIA, ENSIM S7). Webapp React + Vite + TypeScript servie par nginx.

GitHub: nbertault/2026_4AFISE_CODEV_Bertault_Tabacco (public).

## Avant de coder

Lis dans cet ordre :

1. `AGENTS.project.md` — stack, arborescence, conventions, données, qualité.
2. `docs/agents/<ton-nom>.md` — ton périmètre et tes préférences (`bertault` ou `harber`).

## Versions et milestones

- Le majeur est figé à `1` : `v1.0.0`, `v1.1.0`, `v1.2.0`… Jamais de `v2.x` sans
  décision explicite de l'équipe.
- Un milestone = une version = exactement une issue de périmètre qui dit ce que
  « livrer » signifie.
- Un milestone ne se ferme que lorsque toutes ses issues sont closes.
- Tout milestone porte le titre `<version> - <sujet>` : `v1.1.0 - Gestion de la
  tension et du temps`, `v1.2.0 - design`, `v1.3.0 - Paramètres joueur`. Un
  milestone sans préfixe de version est refusé, même temporaire.
- Le majeur reste à `1`. Un milestone principal prend le prochain mineur libre
  (`v1.5.0`, `v1.6.0`…) ; une sous-version (`v1.5.1`) découpe une sous-partie
  d'un milestone principal existant. GitHub ne gère pas les milestones imbriqués :
  le lien est déclaratif, et la description de la sous-version nomme son parent
  (`Sous-milestone de v1.5.0 - Interventions sur les manifestations`). L'agent qui
  crée le milestone choisit ce numéro, l'annonce, et ne laisse jamais la version
  « à définir ».
- Toute issue rattachée à un milestone reprend le même préfixe : `v1.2.0 - Ajouter
  les sprites de foule`. Une issue sans version reste hors milestone, et ne se
  rattache jamais à un milestone sans être renommée.
- Le découpage — ce que contient une version — reste une décision d'équipe.

## Branches

- Format : `<type>/<slug-minuscule>`, avec `type` dans `feature`, `feat`, `fix`, `chore`, `docs`.
  Exemples : `feature/carte`, `fix/docker-healthcheck`.
- Les branches de travail utilisent `feature/`. Attention : les scripts `git-feature`
  ne connaissent que `feat/`, `fix/`, `chore/` et `docs/`. Au moment de livrer une
  branche `feature/`, soit la renommer (`git branch -m feature/<sujet> feat/<sujet>`),
  soit ouvrir la pull request manuellement.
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
- Toucher un fichier hors de son périmètre (voir `docs/agents/<nom>.md`) se justifie dans
  la description de la PR.
- Une PR indique ce qui a été vérifié, pas seulement ce qui a été fait.

## Licence

Code du projet : usage académique, dépôt public. Les données d'arrondissements sont
sous **ODbL** (Ville de Paris) : attribution obligatoire dans l'interface et le README,
et toute base dérivée reste sous ODbL.

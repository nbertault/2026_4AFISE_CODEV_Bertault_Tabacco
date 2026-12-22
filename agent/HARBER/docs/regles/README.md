# Règles et déroulement d'une partie

Ce dossier décrit **comment se joue une partie** : résolution du combat, vagues,
jauge de tension, conditions de fin et déroulement pas à pas. C'est le complément
« règles » des fiches de personnages (`../personnages.md`) et de la direction
artistique (`../art-direction.md`).

## Statut

- **Spécification, pas de code.** L'implémentation (`src/game/`) appartient au pôle
  développement ; ce dossier est la référence lisible par un humain.
- **Sources de vérité** : `../data/police.json`, `../data/armes.json`,
  `../data/escalade.json`. Les formules dérivées sont rappelées dans `01-combat.md`
  et détaillées dans `../police.md` ; les armes et la jauge dans `../armes.md`.
- **Propositions** : la résolution des vagues (convention de temps, ciblage, remise
  à plein des PV, round = 10 s, conditions de fin) est une **proposition de game
  design à valider**. Elle est marquée `[proposé]` dans les documents.
- **Unités de référence** : les 3 policiers et les 3 manifestants proposés dans
  `../personnages.md` ; `data/police.json` contient toujours les 12 anciennes
  unités et les manifestants n'ont pas encore de JSON. Les armes des manifestants
  sont décrites dans `../armes-manifestants.md` (proposition).

## Sommaire

| Document | Contenu |
| --- | --- |
| `01-combat.md` | Échelles, grandeurs dérivées, convention de temps, résolution d'un duel, **condition pour battre un ennemi**, contact/distance, traits |
| `02-vagues-escalade-victoire.md` | Vagues types, budget de déploiement, jauge de tension, conditions de fin |
| `03-deroulement-partie.md` | Déroulement pas à pas, phase par phase |
| `04-exemple-partie.md` | Partie type chiffrée : 3 vagues, 3 files, 15 points |

## Vocabulaire

| Terme | Sens |
| --- | --- |
| **File** | Couloir de jeu (une case de large) où sont déployées les unités. La foule vient de la gauche, la police tient la droite |
| **Unité** | Un policier déployé avec son arme active |
| **Ennemi** | Un manifestant avec son arme |
| **Vague** | Un lot d'ennemis à repousser |
| **Round** | 10 s de jeu `[proposé]` ; les recharges sont exprimées en secondes |
| **Escalade** | Somme des escalades des armes policières actives ; alimente la jauge de tension |
| **Budget** | Points de déploiement du scénario (12–20 typiquement) |
| **Percée** | Une file n'a plus d'unité vivante : la foule passe |

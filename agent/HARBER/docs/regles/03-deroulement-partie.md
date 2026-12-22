# 03 — Déroulement d'une partie

> Statut : déroulé **proposé** `[proposé]` pour organiser une partie à la main (ou,
> plus tard, en jeu). Il s'appuie sur `01-combat.md` et
> `02-vagues-escalade-victoire.md`.

## Vue d'ensemble

```
Preparation -> Deploiement -> [ Vague 1 -> Entrevague -> Vague 2 -> Entrevague -> Vague 3 ] -> Bilan
```

## Phase 0 — Préparation du scénario

1. Choisir le **nombre de files** (3 dans l'exemple) et le **nombre de vagues** (3).
2. Fixer le **budget de points** (12–20 ; l'exemple utilise 15).
3. Dresser la **liste des vagues** : pour chaque file, les manifestants et leur arme.
4. Vérifier les **armes débloquées** (tier II/III conditionnés à l'usage, voir
   `../armes.md`).

## Phase 1 — Déploiement

1. Placer une unité par file, dans la limite du budget et des `armesAutorisees`.
2. Calculer les **stats effectives** de chaque unité (`base + arme`, pas de plafond
   à 10, plancher à 0), puis `PV = déf × 20`, `dégâts = att`, `recharge = 20 − mob`.
3. Calculer l'**escalade totale** = somme des escalades des armes actives.
4. Lire la jauge de tension :
   - 0–5 → nominal, on continue ;
   - 6–9 → tension, les effets s'appliquent dès le premier round ;
   - ≥ 10 → **incident : mission perdue**, la partie s'arrête (même avant le contact).

## Phase 2 — Résolution d'une vague

Pour chaque vague, dans l'ordre :

1. **Annonce** : lire la composition de la vague, file par file.
2. **Duel par file** : appliquer la fiche de calcul de `01-combat.md` §7.
   - `N` coups pour tuer la cible, `T` secondes, dégâts encaissés `E`.
   - Si `E < PV` du défenseur : l'ennemi tombe, noter les **PV restants**.
   - Sinon : l'unité tombe.
3. **Percée** : si une file n'a plus d'unité vivante → **défaite immédiate**.
4. **Effets de la tension** (si 6–9) : foule +25 %, opinion −1 cran par round.
5. Passer à la vague suivante.

## Phase 3 — Entrevague `[proposé]`

1. Remettre les **PV à plein**.
2. Le joueur peut **réviser** sa composition dans le même budget (changer d'arme,
   remplacer une unité).
3. **Recalculer** l'escalade et relire la jauge (incident ≥ 10 = mission perdue).
4. Retour en Phase 2 pour la vague suivante.

## Phase 4 — Bilan

Appliquer la table des conditions de fin (`02-vagues-escalade-victoire.md` §5) :

| Cas | Verdict |
| --- | --- |
| 3 vagues repoussées, aucune percée, escalade ≤ 5 | Victoire nette |
| 3 vagues repoussées, escalade 6–9 | Victoire sous tension |
| Escalade ≥ 10 à un moment quelconque | Incident — mission perdue |
| Une file sans unité | Défaite — la foule perce |

## Checklist du meneur de jeu

- [ ] Scénario : files, vagues, budget.
- [ ] Déploiement : armes autorisées, stats effectives, coût total ≤ budget.
- [ ] Escalade totale calculée et seuils vérifiés.
- [ ] Chaque vague résolue : `N`, `T`, `E`, PV restants par file.
- [ ] Percée vérifiée après chaque vague.
- [ ] Tension appliquée (si 6–9) ; incident arrêté (si ≥ 10).
- [ ] Bilan consigné.

Voir `04-exemple-partie.md` pour une partie complète chiffrée.

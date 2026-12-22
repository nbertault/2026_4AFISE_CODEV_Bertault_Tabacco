# 01 — Règles de combat

> Statut : §1 à §3 **acquis** (dérivés de `data/police.json`, `data/armes.json` et
> `../police.md`). §4 à §7 : **proposition** `[proposé]` à valider côté game design.

## 1. Échelle

Trois statistiques de base, de 0 à 10 :

| Statistique | Sens |
| --- | --- |
| `attaque` | force de frappe, capacité à repousser ou neutraliser |
| `defense` | tenue du dispositif, capacité à encaisser |
| `mobilite` | rapidité de projection **et** tempo (recharge de la carte) |

## 2. Grandeurs dérivées (jamais stockées)

| Grandeur | Formule |
| --- | --- |
| Points de vie | `defense × 20` |
| Dégâts | `attaque` |
| Recharge | `20 − mobilite` secondes |
| Somme | `attaque + defense + mobilite` (indicatif) |
| Rendement | `somme / cout` (indicateur d'équilibrage) |

## 3. Statistiques effectives

`stat effective = stat de base + modificateurs de l'arme active`.

- **Pas de plafond à 10** sur les stats effectives ; seul un **plancher à 0**
  s'applique (règle de saturation, `../police.md`).
- Le `cout` de l'arme **s'ajoute** à celui de l'unité dans le budget.
- Chaque point de mobilité perdue ajoute **1 s** de recharge (`−1 mob = +1 s`).
- `effectif` est informatif (affichage, crédibilité) : il n'entre dans aucun calcul.

Exemple : CRS `défense 10` + bouclier de siège `+9` = **19 de défense → 380 PV**.

## 4. Convention de temps `[proposé]`

- **1 round = 10 s** de jeu.
- Un combattant porte son **premier coup à `t = 0`**, puis un coup à chaque fois que
  sa recharge est écoulée : `t = 0, recharge, 2 × recharge, …`.
- Pour `N` coups, le dernier tombe à **`T = (N − 1) × recharge`**.
- **Coup simultané** : par prudence, on compte le coup de l'adversaire tombant à `T`
  dans les dégâts encaissés (majoration, jamais minoration).
- Aucun hasard : la résolution est **déterministe**.

## 5. Résolution d'un duel `[proposé]`

- Une **file** est un couloir : la foule vient de la gauche, la police tient la droite.
- Chaque camp cible **le premier ennemi de la file** (la tête). Tant qu'il a des PV,
  les coups suivants lui sont adressés ; à `PV ≤ 0`, il est retiré et la cible
  devient le suivant.
- Toutes les unités vivantes frappent à leur cadence ; une unité qui tombe à 0 PV
  est retirée du jeu.
- **Contact / distance** : une arme est « au contact » si son `usage` déclaré est
  `contact` (matraque, chien, batte, clé, bouteille, tuyau). Les armes à feu, le
  lacrymogène, le lance à eau et le cocktail molotov (jet) sont **à distance**.
- **`parade`** (matraque III) : −20 % sur les dégâts subis **au contact** uniquement.
  Un molotov n'est donc pas concerné.
- Les autres traits s'appliquent tels que décrits dans `data/armes.json`
  (`traitDescription`) ; voir aussi `../armes.md`.

## 6. Condition pour battre un ennemi `[proposé]`

> **Battre un ennemi = lui infliger `PV_cible` dégâts avant de tomber soi-même.**

Procédure :

1. `PV_cible = defense_cible × 20`
2. `N = arrondi_sup(PV_cible / degats_attaquant)` — nombre de coups nécessaires
3. `T = (N − 1) × recharge_attaquant` — instant du coup décisif
4. `coups_subis = plancher(T / recharge_cible) + 1`
5. `degats_subis = coups_subis × degats_cible`, puis × 0,8 si la cible a `parade`
   et que l'arme adverse est au contact
6. **Victoire du duel si `degats_subis < PV_attaquant`** ; PV restants =
   `PV_attaquant − degats_subis`

Exemple : Policier fusil (`Att 16`, `PV 140`, recharge 14 s, armes à feu II) contre
Manifestant casseur + batte II (`Att 10`, `PV 100`, recharge 16 s) :

- `N = arrondi_sup(100 / 16) = 7` coups → `T = (7 − 1) × 14 = 84 s`
- `coups_subis = plancher(84 / 16) + 1 = 6` → `6 × 10 = 60` dégâts
- `60 < 140` → **gagné**, il reste **80 PV** au fusil.

## 7. Fiche de calcul rapide

```
cible :    PV_c   = def_cible x 20
coups :    N      = ceil(PV_c / degats_attaquant)
temps :    T      = (N - 1) x recharge_attaquant
encaisse : E      = (floor(T / recharge_cible) + 1) x degats_cible
           E      = E x 0,8 si parade et arme de contact
issue :    gagne si E < PV_attaquant ; PV restants = PV_attaquant - E
```

Limites connues de ce modèle (à trancher côté game design) : les règles de
déplacement (avance de la foule, recul, cases), la portée et la gestion de
plusieurs unités par file ne sont pas encore spécifiées.

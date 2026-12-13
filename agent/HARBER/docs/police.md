# Unités de police

Source de vérité : `../data/police.json`. Ce document explique comment le lire ;
en cas de divergence, **c'est le JSON qui a raison**.

## Échelle

Trois statistiques seulement, de 0 à 10 :

| Statistique | Sens |
| --- | --- |
| `attaque` | force de frappe, capacité à repousser ou neutraliser |
| `defense` | tenue du dispositif, capacité à encaisser |
| `mobilite` | rapidité de projection **et** tempo (recharge de la carte) |

## Valeurs dérivées (jamais stockées)

| Grandeur | Formule | Pourquoi non stockée |
| --- | --- | --- |
| Somme | `attaque + defense + mobilite` | indicatif, se recalcule |
| Rendement | `somme / cout` | indicateur d'équilibrage, pas une donnée de jeu |
| Points de vie | `defense * 20` | une seule règle à changer le jour où on rééquilibre |
| Dégâts | `attaque` | idem |
| Recharge | `20 - mobilite` secondes | mobilité 10 → 10 s, mobilité 4 → 16 s |

Tout est recalculé par `tools/Show-Stats.ps1`. Aucun tableau de ce dossier n'est
écrit à la main.

## Les 12 unités

| Famille | Unité | att. | déf. | mob. | Coût | Effectif | Jouable |
| --- | --- | --: | --: | --: | --: | --: | :-: |
| Police nationale | Gardien de la paix | 4 | 5 | 6 | 1 | 1 | oui |
| Police nationale | Brigadier | 6 | 6 | 6 | 2 | 1 | oui |
| Police nationale | Major | 6 | 8 | 5 | 2 | 1 | oui |
| Police nationale | Commissaire | 4 | 10 | 4 | 3 | 1 | oui |
| Maintien de l'ordre | CRS | 4 | 10 | 5 | 4 | 100 | oui |
| Maintien de l'ordre | Gendarme mobile | 5 | 9 | 6 | 4 | 120 | oui |
| Spécialisée | BAC | 8 | 5 | 9 | 3 | 4 | oui |
| Spécialisée | BRI | 9 | 7 | 8 | 5 | 6 | oui |
| Spécialisée | Brigade canine | 6 | 4 | 6 | 1 | 2 | oui |
| Spécialisée | Motard | 4 | 3 | 10 | 1 | 2 | oui |
| Élite | GIGN | 10 | 9 | 9 | 7 | 15 | non |
| Élite | RAID | 10 | 8 | 10 | 7 | 30 | non |

## Règle de saturation

Les bonus d'arme **s'ajoutent aux statistiques de base sans plafond à 10**.

- `0..10` est l'échelle des **statistiques de base**, celle qui sert à comparer les
  unités entre elles.
- Les statistiques **effectives** (base + arme) peuvent dépasser 10 : une CRS
  `défense 10` avec un bouclier de siège `+9` atteint **19**, soit 380 PV.

C'est volontaire : plafonner à 10 aurait rendu les tiers III strictement inutiles sur
les unités déjà hautes (constat fait par `Validate-Data.ps1`, qui le signalait 70 fois
avant correction). Seul un **plancher à 0** s'applique.

## Effectif et coût

`effectif` est l'effectif réel que représente l'unité (un gardien seul, une compagnie
CRS de 100 personnes). Il ne sert pas au calcul du coût : il sert à l'affichage et à
la crédibilité du scénario.

`cout` est un nombre de **points de déploiement**. Un scénario typique dispose de
12 à 20 points.

## Décisions encore ouvertes

1. **GIGN et RAID à `jouable: false`.** Ils sont écrits comme NPC par défaut
   (boss d'assaut, apparition scénarisée). Passer à un déblocage tardif se fait en
   changeant ce booléen — aucun autre fichier à toucher.
2. **Pas de statistique de `négociation`.** Elle a été volontairement écartée : elle
   reviendrait à un quatrième axe. Si elle est ajoutée, il faut rééquilibrer les 12
   unités, pas seulement GIGN et RAID.
3. **Le champ `visuel` est indicatif.** Il décrit la direction artistique dans les
   données, il ne remplace pas `../docs/art-direction.md`.

## Champs du JSON

| Champ | Type | Obligatoire | Notes |
| --- | --- | :-: | --- |
| `id` | string | oui | identifiant stable, `snake_case` |
| `nom` | string | oui | nom complet |
| `nomCourt` | string | oui | affichage en jeu |
| `corps` | string | oui | doit exister dans `corps[]` |
| `famille` | string | oui | regroupement d'affichage |
| `role` | string | oui | une phrase |
| `stats` | objet | oui | `attaque`, `defense`, `mobilite`, 0–10 |
| `cout` | entier | oui | 1–10 |
| `effectif` | entier | oui | ≥ 1 |
| `jouable` | booléen | oui | |
| `armeDefaut` | string | oui | doit figurer dans `armesAutorisees` |
| `armesAutorisees` | string[] | oui | doit référencer des familles existantes |
| `visuel` | objet | non | direction artistique |

Contrôle : `tools/Validate-Data.ps1`.

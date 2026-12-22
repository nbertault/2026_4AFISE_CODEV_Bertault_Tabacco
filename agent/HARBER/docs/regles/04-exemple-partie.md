# 04 — Partie exemple : « Barrage de la rue »

Partie type en **3 files**, **3 vagues**, **budget 15 points**, jouée avec les
règles de `01-combat.md`, `02-vagues-escalade-victoire.md` et
`03-deroulement-partie.md`.

> Les valeurs des 3 policiers et des 3 manifestants sont les **propositions** de
> `../personnages.md` ; les armes policières sont dans `../data/armes.json` ; les
> armes des manifestants sont dans `../armes-manifestants.md` (proposition).
> La résolution est déterministe, sans hasard. Les PV repartent à plein à chaque
> vague.

## 1. Déploiement (15 points, escalade 4 → nominal)

| File | Unité | Arme | Coût | Att | Déf | Mob | PV | Dégâts | Recharge | Esc. |
| :-: | --- | --- | --: | --: | --: | --: | --: | --: | --: | --: |
| 1 | Policier fumigène | Bouclier I | 4 | 5 | 12 | 3 | **240** | 5 | 17 s | 0 |
| 2 | Policier flashball | Matraque III | 3 | 11 | 6 | 6 | **120** | 11 | 14 s | 1 |
| 3 | Policier fusil | Armes à feu II | 8 | 16 | 7 | 6 | **140** | 16 | 14 s | 3 |

- Coût total : `4 + 3 + 8 = 15` points.
- Escalade totale : `0 + 1 + 3 = 4` → **nominal** (0–5).
- Trait actif : `parade` sur la file 2 (matraque III) — −20 % sur les dégâts de
  contact.

## 2. Vague 1 — « Les isolés »

**Ennemis** : 1 manifestant isolé par file, bouteille cassée I → `Att 3 + 2 = 5`,
`PV 60`, `Def 3`, recharge 14 s. **Condition pour en battre un** : lui infliger
**60 dégâts**.

| File | Coups `N` | Temps `T` | Dégâts encaissés `E` | PV restants |
| :-: | --: | --: | --- | --: |
| 1 (fumigène) | 12 | 187 s | 14 × 5 = 70 | 170 / 240 |
| 2 (flashball) | 6 | 70 s | 6 × 5 × 0,8 = 24 | 96 / 120 |
| 3 (fusil) | 4 | 42 s | 4 × 5 = 20 | 120 / 140 |

Vague repoussée. Escalade toujours 4.

## 3. Vague 2 — « Les casseurs »

**Ennemis** : 1 manifestant casseur par file, batte cloutée II → `Att 6 + 4 = 10`,
`PV 100`, `Def 5`, recharge 16 s. **Condition pour en battre un** : lui infliger
**100 dégâts**.

| File | Coups `N` | Temps `T` | Dégâts encaissés `E` | PV restants |
| :-: | --: | --: | --- | --: |
| 1 (fumigène) | 20 | 323 s | 21 × 10 = 210 | **30 / 240** (limite) |
| 2 (flashball) | 10 | 126 s | 8 × 10 × 0,8 = 64 | 56 / 120 |
| 3 (fusil) | 7 | 84 s | 6 × 10 = 60 | 80 / 140 |

Vague repoussée. Le fumigène est au bord de la rupture : c'est un mur, pas un tueur.
Escalade 4.

## 4. Vague 3 — « Les échauffeurs »

**Ennemis** : 1 manifestant échauffeur par file, cocktail molotov III →
`Att 7 + 7 = 14`, `PV 40`, `Def 2`, recharge 13 s. **Condition pour en battre un** :
lui infliger **40 dégâts**. Le molotov est à distance : `parade` ne s'applique pas.

| File | Coups `N` | Temps `T` | Dégâts encaissés `E` | PV restants |
| :-: | --: | --: | --- | --: |
| 1 (fumigène) | 8 | 119 s | 10 × 14 = 140 | 100 / 240 |
| 2 (flashball) | 4 | 42 s | 4 × 14 = 56 | 64 / 120 |
| 3 (fusil) | 3 | 28 s | 3 × 14 = 42 | 98 / 140 |

Vague repoussée.

## 5. Bilan

| Critère | Résultat |
| --- | --- |
| Vagues repoussées | 3 / 3 |
| Percée | non |
| Escalade finale | 4 → **nominal** |
| **Verdict** | **Victoire nette — maintien de l'ordre réussi** |

## 6. Variante — si la vague 3 est escortée

Si chaque échauffeur arrive derrière un **isolé** (bouteille cassée I, `Att 5`,
`PV 60`, recharge 14 s), les calculs montrent le piège doctrinal :

- **File 3 (fusil)** : isolé tué en 4 coups (`T = 42 s`), échauffeur en 3 coups
  (`T = 84 s`) ; encaissé `20 + 98 = 118` → **22 PV restants**. Tient.
- **File 2 (flashball)** : avec la matraque III, l'unité tombe avant d'avoir entamé
  l'échauffeur (`E = 24 + 84 = 108` à `t = 70 s`, puis `122 > 120` à `t = 78 s`).
  Avec **armes à feu III** (`Att 16`, `PV 100`, escalade 4), elle tombe à `t = 65 s`
  avec l'échauffeur à 24 PV : seul le trait `suppressif` (file figée 1 round par
  coup) pourrait la sauver, et son interaction avec la recharge reste à préciser.
- **File 1 (fumigène)** : tombe avec le bouclier I. Même au **lacrymogène III**
  (`Att 11`, `PV 180`, recharge 16 s, escalade 3), elle tombe à `t = 130 s` avec
  l'échauffeur à 7 PV.

**Lecture** : la vague escortée n'est pas seulement plus dure, elle piège la
doctrine. Pousser les tiers III sur les files 1 et 2 porterait l'escalade à
`3 + 4 + 3 = 10` → **incident** (mission perdue). C'est le cœur du serious game :
la puissance tactique se paie en légitimité.

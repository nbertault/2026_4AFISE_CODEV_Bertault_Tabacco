# Armes et évolution

Source de vérité : `../data/armes.json`. La jauge de tension est dans
`../data/escalade.json`.

## Principe

Une arme n'est pas un objet qu'on achète : c'est un **module de progression** attaché
à une unité. Chaque famille a **trois tiers** (I → II → III), et monter en tier ne
consiste pas seulement à frapper plus fort : cela coûte plus cher, pénalise la
mobilité et **augmente l'escalade**.

## Les trois tiers

Chaque tier porte :

| Champ | Sens |
| --- | --- |
| `niveau` | 1, 2 ou 3 |
| `nom` | désignation réelle (doctrine française) |
| `stats` | modificateurs appliqués aux stats de base de l'unité |
| `cout` | points de déploiement supplémentaires |
| `escalade` | 0 à 4, ajouté à la jauge de tension |
| `trait` | mot-clé d'effet, optionnel |
| `traitDescription` | phrase lisible par un joueur |

## Les 11 familles

| Famille | Rôle | Tiers |
| --- | --- | --- |
| `matraque` | contact | télescopique → bâton → tonfa |
| `bouclier` | protection | anti-émeute → pavois → bouclier de siège |
| `lacrymogene` | zone | fumigène → grenade → lanceur |
| `lance_a_eau` | zone | portative → fourgon → canon |
| `pie` | neutralisation | simple → double → longue portée |
| `armes_a_feu` | force | pistolet → fusil à pompe → fusil d'assaut |
| `sonore` | soutien | mégaphone → sirène → diffuseur directionnel |
| `drone` | renseignement | observation → thermique → détecteur |
| `barrieres` | protection | Vauban → herse → cheval de frise |
| `chien` | renseignement | recherche → défense → piste |
| `outillage` | obstacle | pied-de-biche → bélier → bélier hydraulique |

Tableau complet, tiers et traits : `tools/Show-Stats.ps1`.

## Règles d'évolution

- **Pas d'achat.** Le tier II s'ouvre après **3 scénarios** où l'arme a servi.
- **Tier III conditionné à la doctrine.** Il s'ouvre après **1 objectif réussi sous le
  seuil de tension**. Autrement dit : on ne débloque pas l'arme lourde en perdant la
  rue, on la débloque en la tenant proprement.
- **Pas de monnaie.** Rien à farmer, rien à acheter : la progression récompense
  l'usage et la retenue.
- **Le coût monte, la mobilité baisse.** C'est le prix du tier : un bouclier III
  coûte +3 points et −3 mobilité, donc **+3 secondes de recharge**.

## Compatibilité unité / arme

Chaque unité déclare `armesAutorisees` dans `police.json`. Le commissaire n'a
**jamais** accès aux armes létales ; le motard n'a **aucune** arme offensive (il est
là pour le tempo).

| Unité | Armes autorisées |
| --- | --- |
| Gardien de la paix | matraque, bouclier, sonore |
| Brigadier | matraque, bouclier, pie |
| Major | bouclier, barrieres, drone |
| Commissaire | sonore, drone, barrieres |
| CRS | bouclier, lacrymogene, lance_a_eau, barrieres |
| Gendarme mobile | bouclier, lacrymogene, lance_a_eau, drone |
| BAC | armes_a_feu, pie, matraque |
| BRI | armes_a_feu, pie, outillage |
| Brigade canine | chien, matraque |
| Motard | sonore |
| GIGN | armes_a_feu, bouclier, outillage |
| RAID | armes_a_feu, outillage |

## La jauge d'escalade

Chaque unité déployée ajoute l'escalade de son arme active à une jauge de tension
globale.

| Tension | État | Effet |
| :-: | --- | --- |
| 0–5 | nominal | rien |
| 6–9 | tension | la foule accélère de 25 %, l'opinion baisse d'un cran par round |
| 10+ | incident | la posture est déclarée en échec, mission perdue |

Conséquence : **les armes à feu gagnent la partie tactique et perdent la partie
politique.** C'est le propos du jeu, pas un malus arbitraire.

## Deux compositions au même budget

**Barrage doctrinal — 12 points, tension 5**

> CRS + bouclier II · Brigadier + PIE II · 2 gardiens + matraque III · Drone I

Sous le seuil. La foule s'use sur le mur, aucune image compromettante.

**Réponse forcée — 12 points, tension 11**

> BAC + armes à feu II · 2 gardiens + matraque I · Motard

Même budget, même rue : incident immédiat, mission perdue avant le premier contact.

## Cohérence des données

`tools/Validate-Data.ps1` vérifie :

- trois tiers contigus par famille (1, 2, 3) ;
- `escalade ∈ [0, 4]` ;
- `cout ≥ 0` ;
- aucune arme autorisée inexistante ;
- aucun tier sans effet (ni statistique, ni trait) ;
- aucune statistique effective négative.

Les **saturations** (bonus qui font dépasser 10) ne sont plus des erreurs : voir la
règle de saturation dans `police.md`.

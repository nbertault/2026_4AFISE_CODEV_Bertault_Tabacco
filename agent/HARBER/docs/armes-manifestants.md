# Armes des manifestants (proposition)

> **Statut : proposition de game design**, pas une donnée de `data/armes.json`.
> Aucune famille manifestante n'existe encore dans les JSON. Les assets sont en
> revanche produits : `art/manifestants/armes/<id>/niveau_<1|2|3>.svg` (props
> 96 × 48, ancrage main droite, pointe vers la gauche) ; voir
> `art-direction.md` §4 et `art-direction.md` §7.

## Principe

Mêmes règles que les armes policières (`armes.md`) : **3 tiers** (I → II → III),
pas d'achat, `escalade ∈ [0, 4]`, `cout` ajouté à celui de l'unité, bonus cumulés
aux stats de base **sans plafond à 10**. Chaque tier III porte **un seul détail
lumineux** (flamme `#F2D16B` ou reflet `#F2F4F8`).

La jauge de tension de référence est celle de `data/escalade.json` : 0–5 nominal,
6–9 tension, ≥ 10 incident.

## Compatibilité avec les 3 manifestants (proposition)

| Manifestant | Arme par défaut | Armes autorisées |
| --- | --- | --- |
| `isole` | `bouteille_cassee` | `bouteille_cassee`, `batte_cloutee`, `tuyau_affute` |
| `casseur` | `batte_cloutee` | `batte_cloutee`, `cle_molette`, `bouteille_cassee` |
| `echauffeur` | `molotov` | `molotov`, `tuyau_affute`, `cle_molette` |

## Les 5 familles

Usage proposé : `molotov` = jet, **à distance** ; les quatre autres = **contact**
(donc soumises à `parade` côté police).

| Famille | Id | Tier | Nom proposé | Stats | Coût | Esc. | Trait proposé |
| --- | --- | :-: | --- | --- | --: | :-: | --- |
| Cocktail molotov | `molotov` | I | Bouteille enflammée | Att +3 | 1 | 3 | — |
| | | II | Cocktail double | Att +5 | 2 | 3 | — |
| | | III | Cocktail au phosphore | Att +7 | 3 | 4 | `feu_persistant` : brûle la file visée 1 round |
| Batte cloutée | `batte_cloutee` | I | Batte courte | Att +2 | 0 | 1 | — |
| | | II | Batte moyenne | Att +4 | 1 | 1 | — |
| | | III | Batte longue | Att +6, Déf +1 | 2 | 2 | `brise_garde` : ignore 1 point de défense |
| Clé à molette | `cle_molette` | I | Clé courte | Att +2 | 0 | 0 | — |
| | | II | Clé moyenne | Att +4 | 1 | 1 | — |
| | | III | Clé longue | Att +6, Déf +1 | 2 | 1 | `ouverture` : ouvre une barrière en 1 round |
| Bouteille cassée | `bouteille_cassee` | I | Bouteille courte | Att +2 | 0 | 1 | — |
| | | II | Bouteille moyenne | Att +3 | 1 | 1 | — |
| | | III | Bouteille longue | Att +5 | 2 | 1 | `coupure` : saignement 1 dégât/round pendant 2 rounds |
| Tuyau affûté | `tuyau_affute` | I | Tuyau court | Att +3 | 1 | 2 | — |
| | | II | Tuyau moyen | Att +4 | 2 | 2 | — |
| | | III | Tuyau long | Att +6 | 3 | 2 | `percant` : ignore les bonus de bouclier I/II |

## Exemple de lecture

Manifestant échauffeur (`Att 7`, `Déf 2`, `Mob 7`, `PV 40`) + cocktail molotov III
(`Att +7`) : **Att 14**, 14 dégâts par coup, recharge 13 s, PV 40.

Ces valeurs sont celles utilisées par la partie exemple de
`regles/04-exemple-partie.md`.

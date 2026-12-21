# 02 — Vagues, escalade et conditions de fin

> Statut : la jauge de tension (§3) et le budget (§2) sont **acquis**
> (`data/escalade.json`, `data/armes.json`, `../armes.md`, `../police.md`). La
> structure des vagues (§1), la remise à plein et les conditions de fin (§4–§5)
> sont **proposées** `[proposé]`.

## 1. Structure d'une vague `[proposé]`

Une partie type = **3 files**, **3 vagues**. Chaque vague annonce, file par file, les
manifestants engagés et leur arme (le premier de la liste est en tête de file).

| Vague | Ennemi | Arme | Att eff. | PV | Recharge | Profil de menace |
| :-: | --- | --- | --: | --: | --: | --- |
| 1 | Manifestant isolé | bouteille cassée I | 3 + 2 = **5** | **60** | 14 s | usure lente, peu dangereux |
| 2 | Manifestant casseur | batte cloutée II | 6 + 4 = **10** | **100** | 16 s | lourd au contact, lent |
| 3 | Manifestant échauffeur | cocktail molotov III | 7 + 7 = **14** | **40** | 13 s | rapide et violent, fragile |

Stats de base des manifestants : `../personnages.md` ; armes :
`../armes-manifestants.md`.

**Menace croissante** : la vague 1 use le dispositif, la vague 2 exige de la tenue,
la vague 3 punit la lenteur (meilleur débit de dégâts du jeu).

## 2. Budget de déploiement

- Budget typique d'un scénario : **12 à 20 points** (`../police.md`).
- `coût total = somme(coût de l'unité + coût de l'arme active)`.
- `effectif` ne se paie pas : c'est un nombre de personnes représentées.
- Pas d'achat, pas de monnaie : les armes se débloquent par l'usage (`../armes.md` :
  tier II après 3 scénarios d'usage, tier III après 1 objectif réussi sous le seuil
  de tension).

## 3. Jauge de tension (escalade)

**Calcul (acquis)** : chaque unité déployée ajoute l'`escalade` de son arme active à
la jauge globale.

```
escalade totale = somme( escalade de l'arme active de chaque unite deployee )
```

| Tension | État | Effet (source `data/escalade.json`) |
| :-: | --- | --- |
| 0–5 | nominal | aucun malus |
| 6–9 | tension | la foule accélère de 25 %, l'opinion publique baisse de 1 cran par round |
| 10+ | incident | la posture est déclarée en échec, **mission perdue** même si la rue est tenue |

- La jauge se lit **au déploiement** et est **recalculée à chaque révision** entre
  deux vagues `[proposé]`.
- Elle peut déjà être en incident avant le premier contact : cf. l'exemple « Réponse
  forcée » de `data/escalade.json` (12 points, escalade 11).
- Conséquence de doctrine : **les armes lourdes gagnent la partie tactique et
  perdent la partie politique.**

## 4. Entre deux vagues `[proposé]`

- Les PV des unités sont **remis à plein** (relève). C'est la configuration qui est
  éprouvée, pas l'usure.
- Le joueur peut **réviser sa composition** (changer d'arme dans les
  `armesAutorisees`, remplacer une unité) dans la limite du **même budget**.
- L'escalade est recalculée ; si elle atteint 10 → incident immédiat.

## 5. Conditions de fin

| Issue | Condition | Statut |
| --- | --- | --- |
| **Victoire nette** | 3 vagues repoussées, aucune percée, escalade finale ≤ 5 | `[proposé]` |
| **Victoire sous tension** | 3 vagues repoussées, escalade finale 6–9 (opinion dégradée) | `[proposé]` |
| **Incident** | escalade ≥ 10 à n'importe quel moment → mission perdue | **acquis** (`escalade.json`) |
| **Défaite** | une file n'a plus aucune unité vivante → la foule perce | `[proposé]` |

## 6. Points à trancher (game design)

1. **Déplacement et portée** : cases, avance de la foule, recul (`repousse`,
   `dispersion`) — non modélisés dans cette version.
2. **Plusieurs unités par file** : ordre de ciblage et distribution des coups.
3. **Échelle d'opinion publique** : le JSON dit « −1 cran par round » sans définir
   le nombre de crans.
4. **Durée d'un round** : fixée ici à 10 s `[proposé]`.
5. **Récompenses entre vagues** : budget constant ici ; à confirmer.
6. **Soin entre vagues** : remise à plein proposée ; alternative = usure continue.

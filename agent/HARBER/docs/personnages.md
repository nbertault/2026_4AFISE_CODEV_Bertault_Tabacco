# Personnages — fiches de design

Source de vérité visuelle : `art-direction.md`. Données gameplay (noms, stats, rôles) :
`../data/police.json` (lecture seule).

> **État des données** : `data/police.json` liste encore les **12 anciennes unités**
> (gardien de la paix, brigadier, major, commissaire, CRS, gendarme mobile, BAC, BRI,
> brigade canine, motard, GIGN, RAID). Les 3 fiches ci-dessous les remplacent côté
> character design ; la migration du JSON est proposée en fin de fichier et relève du
> game design (hors périmètre de l'agent character designer).

## Gabarit commun aux 3 unités

- **Canvas** : 256 × 256, pieds ancrés en `(128, 256)`, regard vers la **gauche**.
- **Calques SVG** : `corps`, `tete`, `prop`, `fx` (ordre de peinture bas → haut).
- **Trait** : contour `#14161B`, 3 px. **Rendu** : cel-shading 2 tons, zéro dégradé.
- **Proportions** : tête ≈ 40 % de la hauteur, mains 2× trop grosses, jambes courtes.
- **Yeux** : 2 gros ovales blancs derrière la visière, pupille flottante vers la
  gauche, clignement toutes les 4 s en `idle`.
- **Palette** : base `#243044` (bleu-nuit), ombre `#151B29`, métal `#2E333D` /
  `#181B22`, **un seul accent saturé par unité, jamais partagé** (voir §2 de
  `art-direction.md`).

---

## Policier flashball (`flashball`)

- **Rôle proposé (JSON à migrer)** : tireur non létal à moyenne portée, repousse une
  file au flashball. Famille `maintien_de_l_ordre`, corps `police_nationale`.
- **Silhouette / repère 64 px** : casque à visière large (bandeau clair continu),
  uniforme bleu nuit, lanceur flashball long à gros tube sous le canon, tenu à deux
  mains vers la gauche, **aucun bouclier**. Le canon dépasse franchement à gauche.
- **Palette** : base `#243044`, ombre `#151B29`, accent unique `#4C8DBF` (visière,
  bille, lueur du canon). Contour `#14161B`.
- **Props** : lanceur flashball (boîte ≤ 96 × 48, gros tube sous le canon et viseur),
  casque à visière, gilet tactique à pochettes.
- **États / FX** : `idle` 8 (oscillation ±2 px, clignement 4 s), `spawn` 6, `attaque` 6
  (recul bref + bille bleue + panache de fumée claire), `touche` 2, `mort` 8.
- **Assets produits** :
  - `art/police/flashball/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/police/flashball.png` — variante pixel art de validation (48 × 56, script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

## Policier fumigène (`fumigene`)

- **Rôle proposé (JSON à migrer)** : lanceur de fumigènes derrière pavois, masque une
  file et tient le barrage. Famille `maintien_de_l_ordre`, corps `police_nationale`.
- **Silhouette / repère 64 px** : pavois haut rectangulaire devant le flanc gauche
  (plus de la moitié de la largeur), casque à visière et oreillette dépassant
  au-dessus, lanceur de fumigènes court au-dessus du bord du pavois. L'insigne
  d'accent au centre du pavois est le point de lecture.
- **Palette** : base `#243044`, ombre `#151B29`, accent unique `#E8B33C` (visière,
  insigne du pavois, bague du lanceur), bord du pavois `#3E4A5B`, métal `#2E333D`.
- **Props** : pavois haut (`ardoise` + panneau `noir-kit`), lanceur de fumigènes court,
  casque à visière, masque à gaz léger.
- **États / FX** : `idle` 8 (clignement 4 s ; le pavois reste fixe, seule la tête
  bouge), `spawn` 6, `attaque` 6 (nuage de fumée gris clair + cylindre roulant),
  `touche` 2, `mort` 8 (le pavois tombe).
- **Assets produits** :
  - `art/police/fumigene/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/police/fumigene.png` — variante pixel art de validation (48 × 56, script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

## Policier fusil (`fusil`)

- **Rôle proposé (JSON à migrer)** : fusilier d'appui, fusil d'assaut en travers du
  corps, force une file au tir. Famille `specialisee`, corps `police_nationale`.
- **Silhouette / repère 64 px** : casque anguleux à visière, fusil long tenu en
  travers du corps vers la gauche (chargeur courbe, crosse, rail de visée), patch
  d'épaule carré. Le fusil en diagonale casse la masse du torse ; le patch est le seul
  aplat chaud.
- **Palette** : base `#243044`, ombre `#151B29`, accent unique `#E4622A` (visière,
  patch d'épaule, bouche du canon au tir), métal `#2E333D` / `#181B22`.
- **Props** : fusil d'assaut (boîte ≤ 96 × 48), casque à visière anguleuse, patch
  d'épaule.
- **États / FX** : `idle` 8 (oscillation ±2 px, clignement 4 s), `spawn` 6, `attaque` 6
  (éclat de bouche orange ; variante « special » : arc blanc du coup de crosse),
  `touche` 2, `mort` 8.
- **Assets produits** :
  - `art/police/fusil/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/police/fusil.png` — variante pixel art de validation (48 × 56, script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

---

## Manifestants

Trois types tirés des planches fournies par Harber — `Homeless_1`, `Homeless_2`,
`Homeless_3` (les doublons de pièces jointes sont ignorés) — et **5 armes uniques**
(molotov, batte cloutée, clé à molette, bouteille cassée, tuyau affûté). Aucune
donnée de gameplay manifestant n'existe encore dans `data/` : rôles, statistiques et
coûts ci-dessous sont des **propositions** à valider côté game design (hors périmètre
character designer). Les pixels des planches de référence n'ont pas été importés :
tout est redessiné dans la grammaire du projet.

### Gabarit commun aux 3 manifestants

- **Canvas** : 256 × 256, pieds ancrés en `(128, 256)`, regard vers la **gauche**.
- **Calques SVG** : `corps`, `tete`, `prop`, `fx` (ordre de peinture bas → haut).
- **Trait** : contour `#14161B`, 3 px. **Rendu** : cel-shading 2 tons, zéro dégradé.
- **Proportions** : tête ≈ 40 % de la hauteur, mains 2× trop grosses, jambes courtes.
- **Yeux** : 2 gros ovales blancs, pupille flottante vers la gauche, clignement toutes
  les 4 s en `idle`.
- **Palette** : base désaturée + **un seul accent saturé par personnage, jamais
  partagé** (voir §2 de `art-direction.md` : vert, rouge, magenta pour les
  manifestants ; bleu-clair, or, orange pour les policiers).

---

## Manifestant isolé (`isole`)

- **Rôle proposé** : foule de base, occupe la rue et use le dispositif ; armé d'une
  bouteille cassée.
- **Silhouette / repère 64 px** : bonnet rond à revers accent, barbe, veste usée
  déchirée, écharpe au col ; main avant tendue vers la gauche tenant une bouteille en
  verre cassée à hauteur de hanche. **Rien au-dessus des épaules**, la bouteille
  dépasse à gauche.
- **Palette** : `#4A4640` / ombre `#2E2A26`, accent unique `#5FAF4C` (écharpe, revers
  de bonnet), verre `#5E8C7A` / `#35594C`, peau `#E9C4A0` / `#C99B76`.
- **Props** : bouteille cassée (dents de verre vers la gauche), bonnet, veste.
- **États / FX** : `idle` 8, `spawn` 6, `attaque` 6 (éclats de verre + trait de
  mouvement), `touche` 2, `mort` 8.
- **Assets produits** :
  - `art/manifestants/isole/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/manifestants/isole.png` — variante pixel art de validation (48 × 56, script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

## Manifestant casseur (`casseur`)

- **Rôle proposé** : briseur de dispositif, fort au contact mais lent ; batte cloutée.
- **Silhouette / repère 64 px** : carrure large, épaules carrées, casquette à visière
  vers la gauche, bandana au front et foulard au cou, gilet sombre ; **batte cloutée
  en diagonale** du bas droit vers le haut gauche, clous dépassant du fût.
- **Palette** : `#3F4A52` / ombre `#28323A`, accent unique `#D6453D` (bandana,
  foulard), bois `#7A5230` / `#4E331E`, clous `#B8B2A6`, peau `#E9C4A0` / `#C99B76`.
- **Props** : batte cloutée, clous, gilet.
- **États / FX** : `idle` 8, `spawn` 6, `attaque` 6 (arc clair du coup de batte +
  éclats de clous), `touche` 2, `mort` 8.
- **Assets produits** :
  - `art/manifestants/casseur/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/manifestants/casseur.png` — variante pixel art de validation (48 × 56, script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

## Manifestant échauffeur (`echauffeur`)

- **Rôle proposé** : lanceur de cocktails molotov, fragile mais très offensif ;
  ouvre une brèche dans le dispositif.
- **Silhouette / repère 64 px** : silhouette fine, capuche ronde autour du visage,
  écharpe à pan pendant ; **bras avant levé** au-dessus de l'épaule gauche tenant un
  cocktail molotov vertical avec chiffon.
- **Palette** : `#4E4438` / ombre `#322B23`, accent unique `#B84FA8` (écharpe, chiffon
  du molotov), verre `#5E8C7A` / `#35594C`, flamme tier III `#F2D16B`, peau `#E9C4A0`
  / `#C99B76`.
- **Props** : cocktail molotov (bouteille + chiffon), capuche, écharpe.
- **États / FX** : `idle` 8, `spawn` 6, `attaque` 6 (traînée de feu + flamme au
  goulot), `touche` 2, `mort` 8.
- **Assets produits** :
  - `art/manifestants/echauffeur/idle_01.svg` — frame idle principale (SVG fait main).
  - `art/manifestants/echauffeur.png` — variante pixel art de validation (48 × 56,
    script).
- **À produire** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`,
  `mort_01..08`.

## Armes des manifestants

Cinq familles de props, chacune en 3 tiers (I → II → III), détaillées dans
`docs/armes-manifestants.md` :

| Famille | Id | Arme de référence | Signal tier III |
| --- | --- | --- | --- |
| Cocktail molotov | `molotov` | `molotov_64x64.png` | flamme `#F2D16B` |
| Batte cloutée | `batte_cloutee` | `nailed_baseball_bat` | reflet sur un clou |
| Clé à molette | `cle_molette` | `pipewrench_64x64.png` | reflet sur la mâchoire |
| Bouteille cassée | `bouteille_cassee` | `broken_glass bottle_64x64.png` | reflet de verre |
| Tuyau affûté | `tuyau_affute` | `sharpened_metal_pipe.png` | reflet sur la lame |

Chaque prop tient dans une boîte **96 × 48 px** ancrée à la main droite, pointe vers
la gauche : tier I ≈ 40 % de la largeur du corps (~44 px), tier III ≈ 80 % (~86 px).

## Migration des données de jeu — proposition (hors périmètre character designer)

À appliquer dans `data/police.json` (= remplacer les 12 `unites` par ces 3), puis
régénérer `docs/stats.md` avec `tools/Show-Stats.ps1` et mettre à jour `docs/police.md`.
Les formules de comptage restent celles du projet (`pointsDeVie = defense * 20`,
`degats = attaque`, `recharge = 20 - mobilite`, `somme = attaque + defense + mobilite`,
`rendement = somme / cout`).

| id | nom | nomCourt | famille | role | att | déf | mob | coût | effectif | armeDefaut | armesAutorisees | jouable |
| --- | --- | --- | --- | --- | --: | --: | --: | --: | --: | --- | --- | :-: |
| `flashball` | Policier flashball | Flashball | maintien_de_l_ordre | Tireur non létal à moyenne portée, repousse une file au flashball. | 6 | 5 | 6 | 2 | 2 | `armes_a_feu` | `armes_a_feu`, `matraque` | oui |
| `fumigene` | Policier fumigène | Fumigène | maintien_de_l_ordre | Lanceur de fumigènes derrière pavois, masque une file et tient le barrage. | 5 | 9 | 4 | 3 | 4 | `lacrymogene` | `lacrymogene`, `bouclier`, `barrieres` | oui |
| `fusil` | Policier fusil | Fusil | specialisee | Fusilier d'appui, fusil d'assaut en travers du corps, force une file au tir. | 9 | 6 | 6 | 4 | 3 | `armes_a_feu` | `armes_a_feu`, `outillage` | oui |

**Réadaptation du comptage des points** (valeurs dérivées avec les formules ci-dessus) :

| Unité | Somme | Coût | Somme / point | PV | Dégâts | Recharge |
| --- | --: | --: | --: | --: | --: | --: |
| Policier flashball | 17 | 2 | 8.5 | 100 | 6 | 14 s |
| Policier fumigène | 18 | 3 | 6 | 180 | 5 | 16 s |
| Policier fusil | 21 | 4 | 5.25 | 120 | 9 | 14 s |

- Barème de déploiement proposé : **coûts 2 / 3 / 4** (au lieu de 1 à 7 pour 12
  unités). Avec un scénario typique à 12–20 points, on déploie 3 à 10 unités, ce qui
  garde la même amplitude de jeu qu'avant avec trois profils seulement.
- `escalade.json` : les deux exemples (`Barrage doctrinal`, `Réponse forcée`)
  référencent encore les anciennes unités → à réécrire (ex. `fumigene` + `bouclier II`,
  `flashball` + `matraque I`, `fusil` + `armes_a_feu II`, `drone I`).
- `armes.json` : pas de famille `flashball` pour l'instant ; l'unité emprunte
  `armes_a_feu` (pistolet I / fusil à pompe II / fusil d'assaut III). Créer une
  famille dédiée (3 tiers) est une décision game design.
- `visuel` des 3 unités : reprendre les champs de `art-direction.md` §3 (base
  `#243044`, accents `#4C8DBF` / `#E8B33C` / `#E4622A`).

### Manifestants — proposition de données (nouveau fichier `data/manifestants.json`)

Aucun fichier `data/` ne décrit encore les manifestants : proposition à appliquer
côté game design, avec les mêmes formules dérivées que `police.json`
(`pointsDeVie = defense * 20`, `degats = attaque`, `recharge = 20 - mobilite`,
`somme = attaque + defense + mobilite`, `rendement = somme / cout`).

| id | nom | nomCourt | famille | rôle | att | déf | mob | coût | effectif | armeDefaut | armesAutorisees | jouable |
| --- | --- | --- | --- | --- | --: | --: | --: | --: | --: | --- | --- | :-: |
| `isole` | Manifestant isolé | Isolé | `foule` | Occupe la rue et use le dispositif à la bouteille cassée. | 3 | 3 | 6 | 1 | 10 | `bouteille_cassee` | `bouteille_cassee`, `batte_cloutee`, `tuyau_affute` | oui |
| `casseur` | Manifestant casseur | Casseur | `foule` | Briseur de dispositif au contact, lent mais dangereux à la batte cloutée. | 6 | 5 | 4 | 2 | 3 | `batte_cloutee` | `batte_cloutee`, `cle_molette`, `bouteille_cassee` | oui |
| `echauffeur` | Manifestant échauffeur | Échauffeur | `foule` | Lanceur de cocktails molotov, fragile et très offensif, ouvre une brèche. | 7 | 2 | 7 | 3 | 2 | `molotov` | `molotov`, `tuyau_affute`, `cle_molette` | oui |

**Valeurs dérivées (comptage des points proposé)** :

| Manifestant | Somme | Coût | Somme / point | PV | Dégâts | Recharge |
| --- | --: | --: | --: | --: | --: | --: |
| Manifestant isolé | 12 | 1 | 12 | 60 | 3 | 14 s |
| Manifestant casseur | 15 | 2 | 7.5 | 100 | 6 | 16 s |
| Manifestant échauffeur | 16 | 3 | 5.33 | 40 | 7 | 13 s |

- `visuel` proposé : reprendre `art-direction.md` §3.4 à §3.6 (bases `#4A4640`,
  `#3F4A52`, `#4E4438` ; accents `#5FAF4C`, `#D6453D`, `#B84FA8`).
- Les 5 familles d'armes (`molotov`, `batte_cloutee`, `cle_molette`,
  `bouteille_cassee`, `tuyau_affute`) sont proposées dans
  `docs/armes-manifestants.md` ; elles ne figurent pas encore dans `data/armes.json`.
- `data/escalade.json` ne référence pas encore les manifestants : à compléter côté
  game design avec les exemples d'armes manifestants.

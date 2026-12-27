# Direction artistique — policiers et armes en 2D

Cible : un rendu **cartoon 2D chunky**, inspiré de la grammaire visuelle des jeux de
défense de jardin sur grille (Plants vs Zombies 2) : gros contours, formes pleines,
yeux énormes, couleurs saturées, animation élastique.

**Aucun personnage, aucun asset et aucune palette ne sont repris de Plants vs
Zombies 2.** On emprunte une *grammaire* (proportions, contour, cel-shading, lecture
par silhouette), pas un modèle. Tout ce qui suit est original.

---

## 1. Les six règles de la grammaire

| Règle | Valeur | Pourquoi |
| --- | --- | --- |
| Proportions | tête ≈ 40 % de la hauteur, mains 2× trop grosses, jambes courtes | lecture immédiate du visage et du geste |
| Trait | contour `#14161B` de 3 px sur une base 256 px | détache l'unité du sol et des autres |
| Rendu | cel-shading **2 tons** (1 ombre + 1 lumière), zéro dégradé | cohérence et coût d'exécution nul |
| Yeux | 2 gros ovales blancs, pupille flottante, clignement toutes les 4 s | c'est là que vit l'expression |
| Couleur | base désaturée (uniforme) + **un seul accent saturé par unité** | identifier le rôle en moins de 200 ms |
| Silhouette | doit rester identifiable **en noir pur à 64 px** | test de validation obligatoire |

### Le test de silhouette

Chaque unité est dessinée en aplat noir, réduite à 64 px, et doit être reconnue sans
couleur. Si deux unités se ressemblent, on change le **prop**, jamais la couleur.

---

## 2. Palette

| Nom | Hex | Usage |
| --- | --- | --- |
| `contour` | `#14161B` | tous les traits, toutes les unités |
| `bleu-nuit` | `#243044` | uniforme et casque des 3 unités |
| `bleu-nuit-ombre` | `#151B29` | ombre cel-shading de l'uniforme |
| `noir-kit` | `#1C1F26` | gilet tactique, cagoule, oreillette |
| `métal` | `#2E333D` | armes (lanceur, fusil) |
| `métal-ombre` | `#181B22` | ombre des armes, crosses, chargeurs |
| `ardoise` | `#3E4A5B` | bord du pavois (Policier fumigène) |
| `blanc` | `#F2F4F8` | yeux, ceinturon, reflets |
| `accent flashball` | `#4C8DBF` (bleu-clair) | visière + bille — Policier flashball |
| `accent fumigène` | `#E8B33C` (or) | visière + insigne du pavois + bague — Policier fumigène |
| `accent fusil` | `#E4622A` (orange) | visière + patch d'épaule + bouche — Policier fusil |
| `manifestant-terre` | `#4A4640` / ombre `#2E2A26` | veste, barbe, bonnet — Manifestant isolé |
| `manifestant-bleu` | `#3F4A52` / ombre `#28323A` | blouson, casquette, gilet — Manifestant casseur |
| `manifestant-kaki` | `#4E4438` / ombre `#322B23` | capuche, sweat, intérieur de capuche — Manifestant échauffeur |
| `accent manifestant isolé` | `#5FAF4C` (vert) | écharpe + revers de bonnet — Manifestant isolé |
| `accent manifestant casseur` | `#D6453D` (rouge) | bandana + foulard — Manifestant casseur |
| `accent manifestant échauffeur` | `#B84FA8` (magenta) | écharpe + chiffon du molotov — Manifestant échauffeur |
| `peau` | `#E9C4A0` / ombre `#C99B76` | visages et mains des manifestants |
| `verre` | `#5E8C7A` / ombre `#35594C` | bouteille cassée, cocktail molotov |
| `bois` | `#7A5230` / ombre `#4E331E` | batte cloutée |
| `clou` | `#B8B2A6` | clous de la batte |
| `chiffon` | `#C9C2B4` / ombre `#8E8778` | chiffon du cocktail molotov |
| `flamme` | `#F2D16B` | flamme du cocktail molotov tier III (détail lumineux unique) |

Règle : **un personnage = une couleur d'accent**. Deux personnages ne partagent jamais
le même accent. Les 3 accents policiers (bleu-clair, or, orange) et les 3 accents
manifestants (vert, rouge, magenta) sont disjoints ; les 6 remplacent les accents des
12 anciennes unités, retirées de la palette avec leurs silhouettes.

---

## 3. Planche des silhouettes

### Policiers — 3 silhouettes

Trois unités seulement, alignées sur les planches fournies par Harber (policier
flashball, policier fumigène, policier fusil). Elles **remplacent les 12 anciennes
silhouettes** (gardien de la paix, brigadier, major, commissaire, CRS, gendarme
mobile, BAC, BRI, brigade canine, motard, GIGN, RAID), retirées de la direction
artistique.

Chaque fiche donne : le gimmick de silhouette, les props, les couleurs et le repère
de lecture à 64 px. Sans les couleurs, les trois formes restent distinctes :
**tube long horizontal** (flashball), **pavois vertical** (fumigène), **diagonale du
fusil** (fusil).

### 3.1 Policier flashball — *tireur non létal*

- **Silhouette** : casque à visière large, uniforme bleu nuit, lanceur flashball
  long à gros tube sous le canon, tenu à deux mains vers la gauche ; aucun bouclier.
- **Props** : lanceur flashball, casque à visière, gilet tactique à pochettes.
- **Couleurs** : `#243044` + accent `#4C8DBF` (visière, bille).
- **Repère 64 px** : le long canon du flashball dépasse franchement à gauche ;
  la visière claire fait un bandeau continu sur le casque.
- **FX** : bille ronde bleue + panache de fumée claire au tir, recul bref.

```
    [===visière===]
   +-------+-------+      <- casque + visière large
   |  o   o        |
   +-------+--+----+
      |#########|       <- gilet
  ============+----     <- lanceur flashball vers la gauche
   /   |    |  \
       |    |
```

### 3.2 Policier fumigène — *mur mobile*

- **Silhouette** : pavois haut rectangulaire devant le flanc gauche, casque à
  visière dépassant au-dessus, lanceur de fumigènes court au-dessus du bord du
  bouclier.
- **Props** : pavois haut, lanceur de fumigènes, casque à visière, masque à gaz léger.
- **Couleurs** : `#243044` + accent `#E8B33C` (visière, insigne du pavois, bague
  du lanceur).
- **Repère 64 px** : le pavois occupe plus de la moitié de la largeur, seule la tête
  casquée dépasse ; l'insigne d'accent au centre du pavois est le point de lecture.
- **FX** : nuage de fumée gris clair, cylindre de fumigène roulant au sol.

```
   [===visière===]
   +----+-------+       <- casque
   |    | ####### |      <- pavois haut
  ======>    #   #
   |    | ####### |
   |    |         |
   |    +---------+
       |    |
```

### 3.3 Policier fusil — *fusilier d'assaut*

- **Silhouette** : casque anguleux à visière, fusil long tenu en travers du corps vers
  la gauche, chargeur courbe, patch d'épaule carré.
- **Props** : fusil d'assaut, casque à visière, patch d'épaule.
- **Couleurs** : `#243044` + accent `#E4622A` (visière, patch, bouche du canon au tir).
- **Repère 64 px** : le fusil en diagonale casse la masse du torse ; le patch d'épaule
  est le seul aplat chaud de la silhouette.
- **FX** : éclat de bouche orange au tir ; arc blanc du coup de crosse (special).

```
   [===visière===]
  +------+------+   [§]   <- patch d'épaule
   |  o   o     |
  ========+=====+         <- fusil en travers, vers la gauche
   /   |   |
       |   |
```

### Manifestants — 3 silhouettes

Trois planches uniques de manifestants (références fournies par Harber, dédoublonnées :
`Homeless_1`, `Homeless_2`, `Homeless_3`) et **5 armes** uniques (molotov, batte
cloutée, clé à molette, bouteille cassée, tuyau affûté). Les formes sont adaptées à
la grammaire fermée du projet ; aucun pixel des planches n'est importé.

Les trois manifestants se distinguent en noir pur par : **bouteille basse + bonnet
rond** (isolé), **épaules carrées + batte en diagonale** (casseur), **capuche ronde
+ bras levé tenant une bouteille** (échauffeur).

### 3.4 Manifestant isolé (`isole`) — *foule de base*

- **Silhouette** : bonnet à revers, barbe, veste usée déchirée, écharpe au col, main
  avant tendue vers la gauche tenant une bouteille en verre cassée à hauteur de hanche.
- **Props** : bouteille cassée (dents de verre vers la gauche).
- **Couleurs** : `#4A4640` / `#2E2A26` + accent `#5FAF4C` (écharpe, revers de bonnet).
- **Repère 64 px** : le bonnet rond et la bouteille qui dépasse à gauche ; aucune
  masse au-dessus des épaules.
- **FX** : éclats de verre clairs + trait de mouvement au lancer.

```
      ___
     /___\      <- bonnet rond + revers accent
    | o o |
    |  _  |     <- barbe
   _|_____|_
  +====+====+
 ==+----+----+  <- bouteille cassee vers la gauche
 /  |    |
    |    |
```

### 3.5 Manifestant casseur (`casseur`) — *briseur*

- **Silhouette** : carrure large, épaules carrées, casquette à visière vers la gauche,
  bandana au front et foulard au cou, gilet sombre, batte cloutée en diagonale tenue
  du bas droit vers le haut gauche, clous dépassant du fût.
- **Props** : batte cloutée, clous, gilet.
- **Couleurs** : `#3F4A52` / `#28323A` + accent `#D6453D` (bandana, foulard).
- **Repère 64 px** : la diagonale de la batte et les clous en pointes cassent la
  masse carrée ; visière de casquette à gauche.
- **FX** : arc clair du coup de batte + éclats de clous à l'impact.

```
    ___/    ___
   /  [========]\   <- casquette + bandana
  |   o   o     |
  |   \___/     |   <- foulard accent
 +====|####|====+
  \   +----+   /
   \\  batte  //   <- diagonale cloutee, haut gauche
```

### 3.6 Manifestant échauffeur (`echauffeur`) — *lanceur*

- **Silhouette** : silhouette fine, capuche ronde autour du visage, écharpe à pan
  pendant, bras avant levé au-dessus de l'épaule gauche tenant un cocktail molotov
  vertical (chiffon au goulot).
- **Props** : cocktail molotov levé, capuche, écharpe.
- **Couleurs** : `#4E4438` / `#322B23` + accent `#B84FA8` (écharpe, chiffon du
  molotov, flamme au tier III).
- **Repère 64 px** : le bras levé et la bouteille verticale dépassent la ligne des
  épaules ; la capuche fait un cercle net autour du visage.
- **FX** : traînée de feu (tier III) + flamme au goulot en `attaque`.

```
      ||  <- bouteille + chiffon accent, bras leve
      ||
     /  \
    | oo |    <- capuche ronde
   _|____|_
  +===++===+
  |  echarpe |\
  +----+-----+
  /    |    \
```

---

## 4. Armes — lisibilité

Une arme est un **prop**, pas un vêtement. Règles :

- une arme tient dans un rectangle de 96 × 48 px, ancré à la main droite ;
- elle se lit **par sa forme**, pas par sa couleur ;
- la taille doit croître avec le tier : tier I = 40 % de la largeur du corps,
  tier III = 80 % ;
- les tiers III ont **un seul détail lumineux** (optique cyan, lentille rouge,
  reflet d'acier) qui signale « cette unité est montée ».

| Famille | Tier I | Tier II | Tier III | Signal visuel du tier III |
| --- | --- | --- | --- | --- |
| Matraque | fine, droite | plus longue, renflée | tonfa avec poignée latérale | reflet d'acier |
| Bouclier | ovale | pavois rectangulaire | pavois + visière intégrée | bande réfléchissante |
| Lacrymogène | petite boîte | grenade ronde | tube lanceur sur l'épaule | fumée verte en FX |
| Lance à eau | pistolet | tuyau + réservoir | canon sur affût | jet continu en FX |
| PIE | pistolet jaune | pistolet double canon | pistolet long | arc électrique 1 frame |
| Armes à feu | pistolet | fusil à pompe | fusil d'assaut | point rouge d'optique |
| Sonore | mégaphone conique | sirène cylindrique | diffuseur parabolique | ondes concentriques |
| Drone | petit quadricoptère | + boule thermique | + capteur orientable | halo de scan |
| Barrières | barrière basse | grille haute | cheval de frise | pointes bien lisibles |
| Chien | chien assis | chien debout | chien tendu en avant | collier réfléchissant |
| Outillage | pied-de-biche | bélier à deux mains | bélier hydraulique | vérin visible |

Le **lanceur flashball** du Policier flashball est un prop d'arme propre à cette unité :
il n'a pas encore de famille dédiée dans `data/armes.json` (à trancher côté game
design — en attendant, l'unité emprunte la famille `armes_a_feu`).

### Armes des manifestants — 5 familles

Planches fournies par Harber (5 armes uniques) adaptées en props à 3 tiers. Fichiers :
`art/manifestants/armes/<id>/niveau_<1|2|3>.svg`, canvas **96 × 48**, main droite
ancrée en `(88, 34)` (`(88, 40)` pour le molotov, incliné de 12°), pointe vers la
gauche. Tier I ≈ 40 % de la largeur du corps (~44 px), tier III ≈ 80 % (~86 px).

| Famille | Tier I | Tier II | Tier III | Signal visuel du tier III |
| --- | --- | --- | --- | --- |
| Cocktail molotov (`molotov`) | petite bouteille + chiffon | bouteille longue + chiffon | bouteille longue + flamme | flamme jaune unique |
| Batte cloutée (`batte_cloutee`) | batte courte, 2 clous | batte moyenne, 3 clous | batte longue, 6 clous | reflet sur un clou |
| Clé à molette (`cle_molette`) | clé courte | clé moyenne | clé longue, mâchoire ouverte | reflet sur la mâchoire |
| Bouteille cassée (`bouteille_cassee`) | corps court, 3 dents | corps moyen | corps long, grandes dents | reflet de verre |
| Tuyau affûté (`tuyau_affute`) | tuyau court | tuyau moyen | tuyau long + lame | reflet sur la lame |

Règles communes : une arme se lit **par sa forme** (orientation, longueur, dents,
mâchoire, pointe), pas par sa couleur ; les tiers I et II restent mats (aucun blanc
lumineux) ; le tier III porte **un seul détail lumineux** (`#F2F4F8` ou flamme
`#F2D16B`).

---

## 5. Spécification technique des assets

### Format

- **Canvas** : 256 × 256 px.
- **Ancrage** : pieds au centre-bas `(128, 256)`.
- **Orientation** : regard vers la **gauche** (la foule vient de la gauche, la police
  est déployée à droite).
- **Format** : SVG de préférence (net à toutes les tailles, diff lisible dans git),
  sinon WebP sur fond transparent.
- **Nommage** : `agent/HARBER/art/police/<id>/<etat>_<frame>.svg` pour la police,
  `agent/HARBER/art/manifestants/<id>/<etat>_<frame>.svg` pour les manifestants, et
  `agent/HARBER/art/manifestants/armes/<arme>/niveau_<1|2|3>.svg` pour les armes
  (props 96 × 48, ancrage main droite).

### Couches

Quatre calques séparés, pour pouvoir animer sans redessiner :

```
fx    <- effets (impact, fumée, ondes)
prop  <- arme tenue
tete  <- tête + expression
corps <- tronc + jambes + uniforme
```

### Feuilles d'animation

| État | Frames | Durée | Boucle |
| --- | :-: | --: | :-: |
| `idle` | 8 | 1,6 s | oui, oscillation ±2 px |
| `spawn` | 6 | 0,4 s | non, squash & stretch |
| `attaque` | 6 | 0,5 s | non, anticipation 2 frames |
| `touche` | 2 | 0,15 s | non, flash blanc plein |
| `mort` | 8 | 0,6 s | non, roulis + étoiles |

### Courbes

- `spawn` : `cubic-bezier(0.2, 1.6, 0.4, 1)` (dépassement élastique).
- `attaque` : `cubic-bezier(0.6, 0, 0.9, 0.2)` (départ lent, frappe sèche).
- `idle` : sinusoïde pure, jamais de rebond.

---

## 6. Intégration dans le projet React

Contraintes du projet (`AGENTS.project.md`) :

- **hors ligne total** : aucun asset distant, aucune police externe ;
- la logique métier ne vit pas dans le JSX ;
- `src/data/` et `src/components/ParisMap.tsx` appartiennent à Nolhan — **ne pas y toucher**.

Proposition de cible, quand la phase visuelle démarrera :

```
src/game/visuel/
  UniteSprite.tsx     <- composant unique, prend { id, etat, frame }
  palettes.ts         <- couleurs ci-dessus, une source unique
src/assets/police/    <- SVG versionnés
```

`UniteSprite` reçoit l'identifiant de l'unité et va chercher le bon SVG : aucun
`switch` recopié dans chaque écran.

### Accessibilité

- respecter `prefers-reduced-motion` : couper `idle`, `spawn` et `mort` ;
- les états ne doivent **jamais** être portés par la couleur seule : le flash
  d'impact est doublé d'un décalage de 2 px ;
- chaque unité exposera un `aria-label` en français (« Policier flashball »).

---

## 7. Variante pixel art

`art/Render-Sprites.ps1` produit une **variante pixel art** de la planche : grille de
48 × 56 px, sprites dessinés par primitives puis contournés automatiquement, exportés
en PNG (plus proche voisin) et en SVG.

C'est une variante **expérimentale**, pas la cible de production : elle sert à valider
les silhouettes et les couleurs à très basse résolution (test des 64 px, §1). La spec
de production reste le vectoriel 256 × 256 décrit ci-dessus.

```powershell
powershell -File agent/HARBER/art/Render-Sprites.ps1
```

Sorties : `art/police-pixel-roster.png`, `art/police-pixel-roster.svg` et
`art/police/<id>.png` pour les 3 unités (`flashball`, `fumigene`, `fusil`) ; puis
`art/manifestants-pixel-roster.png/.svg` et `art/manifestants/<id>.png` pour les 3
manifestants (`isole`, `casseur`, `echauffeur`) ; puis
`art/manifestants-armes-pixel-roster.png/.svg` et
`art/manifestants/armes/<arme>.png` pour les 5 armes (`molotov`, `batte_cloutee`,
`cle_molette`, `bouteille_cassee`, `tuyau_affute`). Le script efface les anciennes
sorties avant de régénérer. Le script est la source : les PNG se régénèrent, ils ne
s'éditent pas à la main.

### Animation de déplacement pixel art `[proposé]`

L'état `deplacement` n'est **pas défini** dans §5 : tout ce qui suit est une
proposition `[proposé]`, pas une règle actée.

`art/Animate-Deplacement.ps1`, appelé par `Render-Sprites.ps1 -Animate` (sans
régénérer les sprites statiques), conserve exactement la grille 48 × 56, les
calques, la palette et les contours `#14161B` des PNG pixel art. Chaque frame est
agrandie ×4 sans lissage (`shape-rendering="crispEdges"`) sur le canvas 256 × 256,
pieds en `(128,256)`, regard vers la gauche. Le cycle fait 8 temps de 0,1 s
(0,8 s, boucle) : alternance des jambes, levée max 2 px, oscillation du buste et
de la tête de 1 px, arme/pavois solidaire du buste.

```powershell
powershell -File agent/HARBER/art/Render-Sprites.ps1 -Animate
```

Sorties par personnage : `deplacement_01.svg` … `deplacement_08.svg` (calques
`corps`, `tete`, `prop`, `fx`), `deplacement.svg` (aperçu autonome animé en 8 pas),
`deplacement_sheet.svg` et `deplacement_sheet.png` (planche des 8 temps). Aperçu
global local : `art/apercu-deplacement.html` et `art/deplacement-preview.png`.
Si `prefers-reduced-motion: reduce` est actif, l'animation s'arrête et des chevrons
noirs (calque `fx`) indiquent la direction vers la gauche. Détail des transitions
et repli : `docs/animation-comportements.md`.

## 8. Ce qui existe et ce qui reste à faire

**Fait**

- **3 fiches de personnages** réécrites dans `docs/personnages.md` et §3 ci-dessus :
  Policier flashball, Policier fumigène, Policier fusil (remplacent les 12 anciennes
  unités).
- **1 frame de production par unité** (SVG fait main, 256 × 256, pieds en `(128,256)`,
  regard vers la gauche, calques `corps` / `tete` / `prop` / `fx`, contour `#14161B`
  3 px, cel-shading 2 tons, accent unique par unité) :
  - `art/police/flashball/idle_01.svg`
  - `art/police/fumigene/idle_01.svg`
  - `art/police/fusil/idle_01.svg`
- **Variante pixel art régénérée** : `art/police-pixel-roster.png/.svg` et
  `art/police/{flashball,fumigene,fusil}.png` (48 × 56, grille de validation).
  L'ancien `art/police/gardien_de_la_paix/idle_01.svg` et les 12 anciens PNG ont été
  supprimés par `Render-Sprites.ps1`.
- **3 fiches de manifestants** dans `docs/personnages.md` et §3 ci-dessus :
  Manifestant isolé (`isole`), Manifestant casseur (`casseur`), Manifestant échauffeur
  (`echauffeur`) — planches de référence dédoublonnées (`Homeless_1/2/3`).
- **1 frame de production par manifestant** (SVG fait main, 256 × 256, pieds en
  `(128,256)`, regard vers la gauche, calques `corps` / `tete` / `prop` / `fx`,
  contour `#14161B` 3 px, cel-shading 2 tons, accent unique par personnage) :
  - `art/manifestants/isole/idle_01.svg`
  - `art/manifestants/casseur/idle_01.svg`
  - `art/manifestants/echauffeur/idle_01.svg`
- **5 familles d'armes de manifestants × 3 tiers** (15 props SVG faits main,
  canvas 96 × 48, ancrage main droite, pointe vers la gauche, tiers I/II mats et
  tier III avec un seul détail lumineux) dans
  `art/manifestants/armes/{molotov,batte_cloutee,cle_molette,bouteille_cassee,tuyau_affute}/`
  et fiche `docs/armes-manifestants.md`.
- **Variante pixel art des manifestants et de leurs 5 armes** régénérée par
  `Render-Sprites.ps1` : `art/manifestants-pixel-roster.png/.svg`,
  `art/manifestants/{isole,casseur,echauffeur}.png`,
  `art/manifestants-armes-pixel-roster.png/.svg`,
  `art/manifestants/armes/<arme>.png` (48 × 56, grille de validation).
- **Animation de déplacement pixel art `[proposé]`** pour les 6 personnages
  (`art/Animate-Deplacement.ps1`, via `Render-Sprites.ps1 -Animate`) :
  `deplacement_01..08.svg` par personnage (48 SVG, 256 × 256, grille 48 × 56 ×4
  sans lissage, calques `corps` / `tete` / `prop` / `fx`), `deplacement.svg`
  (aperçu animé 8 temps / 0,8 s), `deplacement_sheet.svg` / `.png` et planches de
  contrôle `art/deplacement-preview.png`, `art/apercu-deplacement.html`.
  Spécification : `docs/animation-comportements.md`.

**Reste à faire**

- **Valider `[proposé]`** : le cycle `deplacement` (8 temps, 0,8 s, levée 2 px,
  oscillation 1 px) et son rendu pixel 2D doivent être relus par un humain et
  intégrés côté application ; `deplacement` n'est pas encore une règle de §5.
- **Frames manquantes (3 unités de police)** : `idle_02..08`, `spawn_01..06`,
  `attaque_01..06`, `touche_01..02`, `mort_01..08` — soit 29 frames par unité, 87 SVG.
- **Frames manquantes (3 manifestants)** : mêmes 29 frames par personnage, 87 SVG
  (`art/manifestants/<id>/<etat>_<frame>.svg`).
- **Migration des données de jeu (hors périmètre character designer)** :
  `data/police.json`, `data/armes.json` (famille flashball ?) et `data/escalade.json`
  (exemples) listent encore les 12 anciennes unités. `docs/police.md` et
  `docs/stats.md` (généré par `tools/Show-Stats.ps1`) suivent le JSON tant qu'il n'est
  pas mis à jour. Proposition de stats/coûts dans `docs/personnages.md`. Les
  manifestants et leurs 5 familles d'armes n'ont pas encore de fichier de données
  (`data/manifestants.json` à créer côté game design) ; proposition chiffrée dans
  `docs/personnages.md` et `docs/armes-manifestants.md`.
- **Test de silhouette noir pur à 64 px** : à valider par l'humain / revue visuelle
  (aplat noir des 3 policiers : tube long, pavois vertical, diagonale du fusil ;
  aplat noir des 3 manifestants : bouteille basse + bonnet rond, épaules carrées +
  batte en diagonale, capuche ronde + bras levé) ; outils de rendu navigateur non
  disponibles pour cet agent. Les grilles de validation 48 × 56 ont été inspectées
  visuellement après génération.
- Le pixel art du §7 reste une variante de validation pour les sprites statiques
  (`idle_01.svg` et les autres états restent vectoriels 256 × 256). Les animations
  de déplacement `[proposé]` reprennent le rendu pixel 2D des PNG ; leur adoption
  comme rendu cible des animations reste à trancher.

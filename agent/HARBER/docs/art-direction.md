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
| `bleu-pn` | `#2B3A67` | uniforme de base Police nationale |
| `bleu-clair` | `#4C8DBF` | accent gardien, motard |
| `or` | `#E8B33C` | grades, boutons, écussons |
| `bordeaux` | `#8C2F39` | major |
| `ardoise` | `#3E4A5B` | CRS, boucliers |
| `vert-otan` | `#4A5D3A` | gendarmerie mobile |
| `orange` | `#E4622A` | BAC |
| `cyan-optique` | `#35D0C0` | BRI (seul point lumineux) |
| `brun-chien` | `#B07A46` | brigade canine |
| `rouge-lentille` | `#C0392B` | GIGN |
| `noir-kit` | `#1C1F26` | GIGN, RAID |
| `blanc` | `#F2F4F8` | patchs, gants, marquages |

Règle : **une unité = une couleur d'accent**. Deux unités ne partagent jamais le même
accent.

---

## 3. Planche des 12 silhouettes

Chaque fiche donne : le gimmick de silhouette, les props, les couleurs et le repère
de lecture à 64 px.

### 3.1 Gardien de la paix — *unité de base*

- **Silhouette** : petit, ventre rond, képi surdimensionné, jambes quasi invisibles.
- **Props** : matraque (tenue comme un club), képi.
- **Couleurs** : `#2B3A67` + accent `#4C8DBF`.
- **Repère 64 px** : le képi déborde de la tête de part et d'autre.

```
      ______
     /      \      <- képi large
    |  o  o  |
     \  __  /      <- visage rond
    __|____|__     <- ventre
   /  |    |  \
      |    |       <- jambes courtes
```

### 3.2 Brigadier — *soutien*

- **Silhouette** : plus grand que le gardien, chevrons sur la manche, joues gonflées.
- **Props** : sifflet dépassant du profil, brassard, matraque.
- **Couleurs** : `#2B3A67` + accent `#E8B33C`.
- **Repère 64 px** : le sifflet dépasse du profil, deux chevrons sur l'épaule.
- **FX** : un anneau sonore s'échappe du sifflet lors du buff.

### 3.3 Major — *unité lourde de milieu de gamme*

- **Silhouette** : épaules carrées, moustache géante, lunettes, classeur sous le bras.
- **Props** : lunettes, classeur, bouclier.
- **Couleurs** : `#2B3A67` + accent `#8C2F39`.
- **Repère 64 px** : la moustache dépasse du visage, les lunettes font deux points clairs.

### 3.4 Commissaire — *ancre*

- **Silhouette** : trapèze sans jambes visibles, manteau-tente, épaulettes dorées.
- **Props** : manteau, gants blancs, **main levée paume ouverte**.
- **Couleurs** : `#1F2A4A` + accent `#E8B33C`.
- **Repère 64 px** : la main levée forme un « stop » lisible.
- **Note** : c'est la seule unité dont l'animation principale est *statique* — elle
  ne bouge que la main.

### 3.5 CRS — *mur*

- **Silhouette** : corps caché derrière un scutum énorme, visière qui luit.
- **Props** : bouclier pavois, casque à visière, matraque.
- **Couleurs** : `#3E4A5B` + accent `#8FA3BF`.
- **Repère 64 px** : le bouclier occupe 70 % de la largeur, seule la tête dépasse.

```
   +=========+
   |  (vis.) |   <- casque
   +---------+
   |         |
   |  BOUCL. |   <- 70 % de la largeur
   |         |
   +---------+
```

### 3.6 Gendarme mobile — *variante mobile du mur*

- **Silhouette** : posture plus droite que la CRS, béret, tenue de campagne.
- **Props** : bouclier plus petit, béret, bâton.
- **Couleurs** : `#4A5D3A` + accent `#C9A227`.
- **Repère 64 px** : le béret incliné et l'écusson hexagonal remplacent la visière.

### 3.7 BAC — *mêlée rapide*

- **Silhouette** : capuche + gilet tactique, **aucun élément de tête officiel**,
  lunettes de nuit.
- **Props** : capuche, gilet, voiture banalisée fantôme en arrière-plan.
- **Couleurs** : `#24262B` + accent `#E4622A`.
- **Repère 64 px** : la silhouette doit paraître *civile* — c'est le contraste volontaire.

### 3.8 BRI — *assaut*

- **Silhouette** : casque, genouillères, fusil large en travers du corps.
- **Props** : casque, genouillères, fusil.
- **Couleurs** : `#243044` + accent `#35D0C0`.
- **Repère 64 px** : l'optique cyan est le seul point lumineux de l'écran.

### 3.9 Brigade canine — *unité à deux corps*

- **Silhouette** : chien chibi devant, laisse tendue, langue sortie.
- **Props** : chien, laisse, museau.
- **Couleurs** : `#2B3A67` + accent `#B07A46`.
- **Repère 64 px** : **deux paires d'yeux** — le chien doit se lire comme une entité
  distincte, pas comme un accessoire.
- **Note** : seule unité à deux points d'ancrage (maître + chien), donc 2 animations
  désynchronisées de 200 ms.

### 3.10 Motard — *éclaireur*

- **Silhouette** : la moto occupe 70 % de la silhouette, roues énormes.
- **Props** : moto, casque rond, gyrophare.
- **Couleurs** : `#1D2B53` + accent `#F2F4F8`.
- **Repère 64 px** : trois cercles (deux roues + un casque), rien d'autre.

### 3.11 GIGN — *boss d'assaut*

- **Silhouette** : larme noire — bouclier rond + tête posée dessus, masque à gaz.
- **Props** : bouclier rond, masque à gaz, fusil.
- **Couleurs** : `#1C1F26` + accent `#C0392B`.
- **Repère 64 px** : deux lentilles rouges sur une masse noire, lisible en une seconde.

### 3.12 RAID — *boss urbain*

- **Silhouette** : casque visière relevée, patch blanc, bélier tenu comme une clé géante.
- **Props** : bélier, casque, patch « RAID ».
- **Couleurs** : `#141821` + accent `#F2F4F8`.
- **Repère 64 px** : le patch blanc est le seul aplat clair de la silhouette.
- **Différenciation avec le GIGN** : le GIGN est *rond* (bouclier), le RAID est
  *angulaire* (bélier + casque carré). Contraste de forme, pas de couleur.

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

---

## 5. Spécification technique des assets

### Format

- **Canvas** : 256 × 256 px.
- **Ancrage** : pieds au centre-bas `(128, 256)`.
- **Orientation** : regard vers la **gauche** (la foule vient de la gauche, la police
  est déployée à droite).
- **Format** : SVG de préférence (net à toutes les tailles, diff lisible dans git),
  sinon WebP sur fond transparent.
- **Nommage** : `assets/police/<id>/<etat>_<frame>.svg`.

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
- chaque unité exposera un `aria-label` en français (« Gardien de la paix »).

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
`art/police/<id>.png`. Le script est la source : les PNG se régénèrent, ils ne
s'éditent pas à la main.

## 8. Ce qui n'est pas encore fait

- **SVG de production** : `art/police/gardien_de_la_paix/idle_01.svg` existe (première frame idle, SVG fait main, style PVZ2 **cubique/bloc** + relief dessin, inspiré des éléments du pixel roster git : kepi bloc, grands yeux carrés, torse/poche/ceinture géométriques, palette fermée respectée). Les 11 autres unités n'ont pas encore de SVG de production.
- **Frames manquantes (gardien)** : `idle_02..08`, `spawn_01..06`, `attaque_01..06`, `touche_01..02`, `mort_01..08`.
- Aucune planche de concept « peinte » n'est versionnée : le modèle d'image n'a pas de credentials valides dans l'environnement.
- Le rendu doit être validé par un **test de silhouette noir pur à 64 px** avant d'être intégré (non exécuté ici : outils de rendu/navigateur non disponibles pour cet agent).
- Le pixel art du §7 reste une variante de validation générée par script, pas l'asset final.

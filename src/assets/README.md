# `src/assets/` — sprites 2D des personnages

Les six SVG présents sont des **placeholders** dessinés dans `src/` à partir de la
charte de `agent/HARBER/docs/art-direction.md` (aucune ressource reprise de
`agent/HARBER/art/`). Ils sont branchés dans le diorama via `src/scene/sprites.ts`
et `src/scene/UniteSprite.tsx` : le diorama affiche l'effectif complet du jeu —
**5 policiers** (tout le dispositif : 2 flashball, 2 fumigène, 1 fusil, posés sur
le quadrillage ou en réserve dans la zone à défendre) et **9 manifestants**
(trois par file, dans l'ordre des vagues : isolé en tête, casseur, échauffeur
derrière).

Quand Harber livrera ses frames animées, il suffira de remplacer ces fichiers ou
de brancher son dossier d'animation derrière le même registre.

## Arborescence

    src/assets/
      police/        flashball.svg, fumigene.svg, fusil.svg
      manifestants/  isole.svg, casseur.svg, echauffeur.svg

## Contrat technique

Repris de `agent/HARBER/docs/art-direction.md` et `docs/agents/harber.md` — les assets livrés
doivent le respecter pour être branchés sans adaptation :

- canvas `256 × 256`, `viewBox="0 0 256 256"` ;
- pieds au centre-bas, en `(128, 256)` ;
- regard vers la gauche ;
- contour `#14161B`, `stroke-width: 3`, `stroke-linejoin: round`, `stroke-linecap: square` ;
- cel-shading deux tons par surface ;
- tête ≈ 40 % de la hauteur, silhouette lisible en noir pur à 64 px ;
- un seul accent saturé par personnage, jamais partagé ; palette fermée ;
- calques `corps` / `tete` / `prop` / `fx`, dans cet ordre de dessin, portés par
  l'attribut `data-layer` (et non `id`, pour éviter les identifiants dupliqués
  quand plusieurs sprites sont inlinés dans le même diorama) ;
- aucune ressource externe : pas de `href`, pas d'`url(http…)`, pas de `@font-face`,
  pas de bitmap — le projet doit rester utilisable hors ligne.

## Animations attendues

`idle` 8, `spawn` 6, `attaque` 6, `touche` 2, `mort` 8 (voir `docs/agents/harber.md`).

## Branchement dans le diorama

- `src/scene/render.ts` : chaque acteur porte `spriteId`, `spriteSize`, `flip` et
  `down` ; la taille écran vaut `rowHeight × 0,95 × cos(elevation)` (un peu réduite
  pour les manifestants). Les unités en réserve sont marquées `reserve` et ne
  portent pas de barre de vie (elles ne sont pas engagées).
- `src/scene/UniteSprite.tsx` : ancre les pieds en `(128, 256)` sur le centre de la
  case, retourne les manifestants pour qu'ils regardent la zone à défendre, et
  estompe les unités à zéro PV.
- `src/scene/StreetScene.tsx` : trie les acteurs en profondeur, remplace les jetons
  colorés par un losange d'ombre discret + le sprite, et place la barre de vie
  au-dessus de la tête.

Les animations (`idle` 8, `spawn` 6, `attaque` 6, `touche` 2, `mort` 8) restent à
produire côté Harber ; les placeholders ne portent que la frame fixe.

## Origine

Les sprites définitifs viendront de `agent/HARBER/art/`, qui est une spécification : rien n'en est
importé ni copié aujourd'hui, et `agent/HARBER/` reste intact. Aucun asset de validation (PNG
régénérés par `Render-Sprites.ps1`) ne doit atterrir ici.

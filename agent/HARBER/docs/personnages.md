# Personnages — fiches de design

Source de vérité visuelle : `art-direction.md`. Données gameplay (noms, stats, rôles) : `../data/police.json` (lecture seule).

## Gardien de la paix (`gardien_de_la_paix`)

- **Rôle (JSON)** : unité de contact polyvalente, remplaçable. Police nationale.
- **Stats (JSON)** : attaque 4, défense 5, mobilité 6, coût 1.
- **Arme par défaut** : matraque.
- **Silhouette / repère 64 px** : képi très large qui déborde de la tête des deux côtés ; ventre rond ; jambes courtes ; matraque tenue devant.
- **Palette** : base `#2B3A67` (bleu-pn), ombre `#1E2A4A`, accent unique `#4C8DBF` (visière du képi). Contour `#14161B` 3 px.
- **Props** : matraque (bâton + tête claire), képi avec écusson.
- **Style retenu** : cartoon chunky type PVZ2, **plus cubique/bloc** (formes rectangulaires chanfreinées, lecture silhouette forte), inspiré des éléments déjà présents dans le git (`art/Render-Sprites.ps1`, `art/police-pixel-roster.svg` : kepi bloc, grands yeux carrés, torse bloc, ceinture/pochette, matraque). Rendu dessin + cel-shading 2 tons, zéro dégradé.
- **Calques SVG** : `fx`, `prop`, `tete`, `corps`.
- **Ancrage** : pieds `(128, 256)`, canvas 256×256, regard vers la gauche.
- **Assets produits** :
  - `art/police/gardien_de_la_paix/idle_01.svg` — frame idle principale (SVG fait main, révisé en version cubique).

## À produire (gardien)

- `idle_02..08.svg`, `spawn_01..06.svg`, `attaque_01..06.svg`, `touche_01..02.svg`, `mort_01..08.svg`.
- Validation silhouette noir pur à 64 px (à faire par l'humain / revue visuelle).

## Notes

- Les PNG pixel art existants (`art/police/*.png`, `art/police-pixel-roster.*`) sont une variante de validation générée par `Render-Sprites.ps1`, pas les assets de production.
- Les autres unités n'ont pas encore de fiche SVG de production.

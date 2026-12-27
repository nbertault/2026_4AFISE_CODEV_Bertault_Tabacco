# Animation — états, comportements et déplacement `[proposé]`

Sources actées : `docs/art-direction.md` §5 (§ technique) et §6 (accessibilité),
`docs/personnages.md`, `docs/regles/01-combat.md` §7 et `docs/regles/02-vagues-escalade-victoire.md`,
`data/escalade.json` (lecture seule, seuils : `nominal` 0–5, `tension` 6–9, `incident` ≥ 10).

> **Statut** : `deplacement` n'est pas défini dans `art-direction.md` §5 ni dans
> `docs/regles/01-combat.md` §7 (qui indique explicitement que l'avance de la foule,
> le recul et les cases ne sont pas encore spécifiés). Tout ce qui concerne
> `deplacement` et les tables de situation ci-dessous est donc **`[proposé]`**.
> Les états `idle`, `spawn`, `attaque`, `touche`, `mort` et leurs durées sont actés
> par `art-direction.md` §5.

## 1. Grammaire actée (rappel)

| État | Frames | Durée | Boucle | Courbe | Source |
| --- | --- | --- | --- | --- | --- |
| `idle` | 8 | 1,6 s | oui | sinusoïde pure, ±2 px, clignement toutes les 4 s | art-direction §5 |
| `spawn` | 6 | 0,4 s | non | `cubic-bezier(0.2, 1.6, 0.4, 1)`, squash & stretch | art-direction §5 |
| `attaque` | 6 | 0,5 s | non | `cubic-bezier(0.6, 0, 0.9, 0.2)`, anticipation 2 frames | art-direction §5 |
| `touche` | 2 | 0,15 s | non | flash blanc plein + décalage 2 px | art-direction §5 |
| `mort` | 8 | 0,6 s | non | roulis + étoiles | art-direction §5 |

Canvas 256 × 256, pieds ancrés en `(128,256)`, regard vers la gauche, calques
peints bas → haut : `corps`, `tete`, `prop`, `fx`. Aucun état ne se lit par la
couleur seule.

## 2. `deplacement` pixel art 2D `[proposé]`

- **Rendu** : reprise stricte de la grille 48 × 56, de la palette et des contours
  `#14161B` des PNG pixel art (`art/police/<id>.png`, `art/manifestants/<id>.png`),
  agrandie ×4 sans lissage (`shape-rendering="crispEdges"`) sur le canvas 256 × 256.
- **Cadence** : 8 temps de 0,1 s, boucle de 0,8 s (`steps(8)`).
- **Mouvement** : alternance des jambes (translation horizontale ±2 px, levée
  maximale 2 px), oscillation verticale du buste, de la tête et du prop de 1 px
  vers le bas aux temps de contact. Aucun déplacement du point d'ancrage.
- **Direction** : regard et avancée vers la gauche (comme les PNG de référence).
- **Fichiers** : `<groupe>/<id>/deplacement_01.svg` … `deplacement_08.svg` (calques
  `corps`, `tete`, `prop`, `fx`), `deplacement.svg` (aperçu animé autonome),
  `deplacement_sheet.svg` / `.png` (planche 8 temps). Générateur :
  `art/Animate-Deplacement.ps1`, appelé par `Render-Sprites.ps1 -Animate`.
- **FX** : aucun FX de pas en fonctionnement normal ; le calque `fx` porte les
  chevrons noirs de repli, masqués par défaut et affichés en mouvement réduit.

### Transitions déterministes `[proposé]`

| État courant | Déclencheur | Transition | Animation |
| --- | --- | --- | --- |
| `spawn` | fin des 6 frames | `spawn` → `idle` | lire `idle` |
| `idle` | ordre de déplacement vers la gauche | `idle` → `deplacement` | `deplacement` en boucle, 0,8 s |
| `deplacement` | ordre d'arrêt | `deplacement` → `idle` | `idle` |
| `deplacement` | attaque disponible / jouée | `deplacement` → `attaque` | `attaque`, 0,5 s, puis retour à l'état de décision |
| `idle` ou `deplacement` | dégâts reçus | → `touche` | `touche`, 0,15 s, puis état de décision |
| tout état sauf `mort` | points de vie à 0 | → `mort` | `mort`, 0,6 s, maintien de la dernière frame |

Une même situation rejoue toujours la même séquence (pas d'aléa).

## 3. Comportements par situation `[proposé]`

Les paliers sont ceux de `data/escalade.json` (actés) ; les réactions d'animation
sont proposées. La phase reprend le vocabulaire de `docs/regles/02-vagues-escalade-victoire.md`.

| Situation | Palier de tension | Phase | Rôle / arme | Animation jouée | Repli mouvement réduit |
| --- | --- | --- | --- | --- | --- |
| Déploiement | `nominal` (0–5) | déploiement | policier (flashball, fumigène, fusil) | `spawn` puis `idle` ; `deplacement` si la vague approche | frame 1 + chevrons `fx` si déplacement |
| Vague calme | `nominal` (0–5) | vague | tous | `idle` 1,6 s ; `deplacement` à l'ordre d'avance ; `attaque` à portée | frame fixe, chevrons `fx` pour la direction |
| Vague sous tension | `tension` (6–9) | vague | tous | `idle` plus court, `deplacement` à cadence pleine ; `attaque` prioritaire | frame fixe, libellé français de l'action |
| Incident | `incident` (≥ 10) | vague | tous | `deplacement` continu, `attaque` sans temps mort, `touche`/`mort` prioritaires | frame fixe, flash remplacé par contour épaissi + décalage 2 px |
| Entre-deux vagues | tous | entre-deux | tous | retour à `idle`, `deplacement` seulement sur ordre | frame fixe |
| Bilan | tous | bilan | tous | `idle` ; unités à 0 PV restent sur `mort` (dernière frame) | frame fixe |

Rôles et armes (actés par `docs/personnages.md` et `docs/armes-manifestants.md`) :
policiers `flashball` (distance, flashball), `fumigene` (pavois + fumigène),
`fusil` (fusil d'assaut) ; manifestants `isole` (foule de base), `casseur` (batte
cloutée), `echauffeur` (cocktail molotov). La durée de `attaque` reste 0,5 s pour
tous ; l'arme active ne change pas la grammaire d'animation, seulement le prop.

## 4. Accessibilité

- `prefers-reduced-motion: reduce` (ou préférence « Réduire les animations ») coupe
  `idle`, `spawn`, `mort` et le cycle `deplacement` ; la frame 1 reste affichée.
- En `deplacement` réduit, les chevrons noirs du calque `fx` (deux chevrons vers la
  gauche) remplacent le mouvement ; l'information ne dépend pas de la couleur.
- Libellés français à prévoir côté intégration (`aria-label` par unité, ex.
  « Policier flashball — se déplace vers la gauche ») ; les SVG livrés portent
  `<title>` et `<desc>` en français.
- Aucun asset distant, aucune police en ligne : SVG et PNG locaux uniquement.

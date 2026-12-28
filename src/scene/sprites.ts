/**
 * Registre des sprites 2D placeholder.
 *
 * Les SVG vivent dans `src/assets/` et sont importés en texte par Vite : ils
 * sont donc inlinés dans le bundle, sans requête réseau ni ressource externe.
 * Ils respectent la charte de `agent/HARBER/docs/art-direction.md` (canvas
 * 256 × 256, pieds en (128, 256), regard vers la gauche, contour 3 px,
 * calques `corps` / `tete` / `prop` / `fx`) sans rien reprendre de
 * `agent/HARBER/art/`.
 */

import flashballSvg from '../assets/police/flashball.svg?raw'
import fumigeneSvg from '../assets/police/fumigene.svg?raw'
import fusilSvg from '../assets/police/fusil.svg?raw'
import isoleSvg from '../assets/manifestants/isole.svg?raw'
import casseurSvg from '../assets/manifestants/casseur.svg?raw'
import echauffeurSvg from '../assets/manifestants/echauffeur.svg?raw'
import type { UnitId } from '../game/units'
import type { ManifestantId } from './manifestants'

export type SpriteId = UnitId | ManifestantId

export const SPRITE_IDS: readonly SpriteId[] = [
  'flashball',
  'fumigene',
  'fusil',
  'isole',
  'casseur',
  'echauffeur',
]

const SOURCES: Readonly<Record<SpriteId, string>> = {
  flashball: flashballSvg,
  fumigene: fumigeneSvg,
  fusil: fusilSvg,
  isole: isoleSvg,
  casseur: casseurSvg,
  echauffeur: echauffeurSvg,
}

/** Libellés lisibles, alignés sur le modèle de jeu et les fiches de design. */
export const SPRITE_LABELS: Readonly<Record<SpriteId, string>> = {
  flashball: 'Policier flashball',
  fumigene: 'Policier fumigène',
  fusil: 'Policier fusil',
  isole: 'Manifestant isolé',
  casseur: 'Manifestant casseur',
  echauffeur: 'Manifestant échauffeur',
}

/** Source SVG complète d'un sprite. */
export function spriteSource(id: SpriteId): string {
  return SOURCES[id]
}

/**
 * Contenu d'un sprite débarrassé de sa balise racine, prêt à être injecté
 * dans un groupe SVG du diorama (le composant gère le placement et l'échelle).
 */
export function spriteBody(id: SpriteId): string {
  return SOURCES[id]
    .replace(/<\?xml[^>]*\?>/g, '')
    .replace(/<svg\b[^>]*>/i, '')
    .replace(/<\/svg>\s*$/i, '')
    .trim()
}

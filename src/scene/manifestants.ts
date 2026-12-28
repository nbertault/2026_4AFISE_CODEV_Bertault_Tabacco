/**
 * Types de manifestants affichés dans le diorama.
 *
 * Le modèle de jeu ne distingue pas encore les profils de foule : chaque file
 * du quadrillage affiche trois manifestants, dans l'ordre des trois vagues du
 * design Harber (`agent/HARBER/docs/regles/02-vagues-escalade-victoire.md`) :
 * l'isolé en tête de file, puis le casseur, puis l'échauffeur en dernier.
 */

export type ManifestantId = 'isole' | 'casseur' | 'echauffeur'

/** Ordre de la file, de la tête (devant) vers l'arrière (derrière). */
export const MANIFESTANT_RANKS: readonly ManifestantId[] = [
  'isole',
  'casseur',
  'echauffeur',
]

/** Manifestant affiché au rang donné d'une file (0 = tête de file). */
export function manifestantForRank(rank: number): ManifestantId {
  const count = MANIFESTANT_RANKS.length
  const index = ((Math.trunc(rank) % count) + count) % count
  return MANIFESTANT_RANKS[index] ?? 'isole'
}

import { INITIAL_STATS, normalizeStats, type PlayerStats } from './stats'

/**
 * État de jeu.
 *
 * Cette tranche ne porte que les statistiques ; la tranche suivante y ajoutera
 * l'horloge et la tension des zones. Tout le reste du jeu doit lire l'état ici
 * plutôt que d'en garder une copie.
 */
export interface GameState {
  readonly stats: PlayerStats
}

/**
 * État de départ, gelé.
 *
 * Le gel n'est pas décoratif : si un composant pouvait modifier les
 * statistiques par effet de bord, la simulation cesserait d'être reproductible
 * et testable. Les évolutions produiront de nouveaux objets, jamais des
 * mutations.
 */
export function createInitialState(): GameState {
  return Object.freeze({ stats: Object.freeze(normalizeStats(INITIAL_STATS)) })
}

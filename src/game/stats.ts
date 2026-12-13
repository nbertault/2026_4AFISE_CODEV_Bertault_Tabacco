/**
 * Statistiques du joueur.
 *
 * Trois jauges bornées, décrites par des fonctions pures : la simulation se
 * teste sans React et sans navigateur, et l'interface ne fait que les lire.
 *
 * Les valeurs réglables vivent dans `balance.ts`, pas ici.
 */

import { INITIAL_STAT_VALUES, STAT_MAX, STAT_MIN } from './balance'

export { STAT_MAX, STAT_MIN } from './balance'

export type StatId = 'effectifs' | 'confiance' | 'renseignement'

export interface PlayerStats {
  readonly effectifs: number
  readonly confiance: number
  readonly renseignement: number
}

/** Départ de partie, recopié depuis les réglages. */
export const INITIAL_STATS: PlayerStats = Object.freeze({ ...INITIAL_STAT_VALUES })

export const STAT_IDS: readonly StatId[] = ['effectifs', 'confiance', 'renseignement']

export const STAT_LABELS: Readonly<Record<StatId, string>> = {
  effectifs: 'Effectifs',
  confiance: 'Confiance',
  renseignement: 'Renseignement',
}

export const STAT_NOTES: Readonly<Record<StatId, string>> = {
  effectifs: "Ce qu'il reste à engager sur le terrain.",
  confiance: "Le regard de la population sur l'action menée.",
  renseignement: "La fiabilité de ce que l'on sait avant d'agir.",
}

export type StatLevel = 'faible' | 'moyen' | 'solide' | 'excellent'

export interface StatLevelStep {
  readonly level: StatLevel
  readonly label: string
  /** Valeur minimale pour atteindre ce palier. */
  readonly min: number
}

/**
 * Paliers communs aux trois statistiques : une valeur haute est toujours
 * favorable, la lecture est donc la même pour toutes.
 */
export const STAT_LEVELS: readonly StatLevelStep[] = [
  { level: 'faible', label: 'Faible', min: 0 },
  { level: 'moyen', label: 'Moyen', min: 25 },
  { level: 'solide', label: 'Solide', min: 50 },
  { level: 'excellent', label: 'Excellent', min: 75 },
]

/**
 * Ramène une valeur dans l'intervalle utile.
 *
 * Les valeurs non finies sont traitées comme inutilisables : `NaN` retombe sur
 * le minimum, les infinis sont ramenés aux bornes par le calcul. On arrondit à
 * l'entier, l'interface n'affiche jamais de décimales.
 */
export function clampStat(value: number): number {
  if (Number.isNaN(value)) {
    return STAT_MIN
  }
  return Math.min(STAT_MAX, Math.max(STAT_MIN, Math.round(value)))
}

/** Applique le bornage à chaque statistique. */
export function normalizeStats(stats: PlayerStats): PlayerStats {
  return {
    effectifs: clampStat(stats.effectifs),
    confiance: clampStat(stats.confiance),
    renseignement: clampStat(stats.renseignement),
  }
}

/** Palier atteint par une valeur. */
export function statLevel(value: number): StatLevel {
  const safe = clampStat(value)
  let level: StatLevel = STAT_LEVELS[0].level
  for (const step of STAT_LEVELS) {
    if (safe >= step.min) {
      level = step.level
    }
  }
  return level
}

/** Libellé du palier atteint, prêt à afficher. */
export function statLevelLabel(value: number): string {
  const level = statLevel(value)
  const step = STAT_LEVELS.find((candidate) => candidate.level === level)
  return step ? step.label : STAT_LEVELS[0].label
}

/** Proportion 0-1, pour la largeur d'une jauge. */
export function statRatio(value: number): number {
  return clampStat(value) / STAT_MAX
}

/**
 * Catalogue des unités d'intervention.
 *
 * Trois unités fixes, sans palier ni amélioration. Chacune coûte des euros sur
 * la part engagée dans l'intervention et des effectifs sur la statistique, et
 * n'est déployable que si une statistique atteint son seuil. Les valeurs
 * chiffrées vivent dans `balance.ts`.
 *
 * Les profils reprennent les trois policiers de référence du design Harber
 * (`agent/HARBER/docs/personnages.md`) : flashball, fumigène, fusil.
 */

import { UNIT_BALANCE } from './balance'
import { clampStat, type PlayerStats, type StatId } from './stats'

export type UnitId = keyof typeof UNIT_BALANCE

export const UNIT_IDS: readonly UnitId[] = ['flashball', 'fumigene', 'fusil']

export interface UnitDefinition {
  readonly id: UnitId
  readonly label: string
  readonly role: string
  /** Coût en euros, prélevé sur la part engagée dans l'intervention. */
  readonly budgetCost: number
  /** Coût en effectifs, prélevé sur la statistique `effectifs`. */
  readonly effectifCost: number
  /** Statistique qui doit atteindre `requiredMin` pour déployer l'unité. */
  readonly requiredStat: StatId
  readonly requiredMin: number
  /** PV maximum d'une unité de ce type. */
  readonly maxHp: number
  /** Nombre d'unités de ce type dans le dispositif initial. */
  readonly rosterSize: number
}

const UNIT_TEXT: Readonly<Record<UnitId, { label: string; role: string }>> = {
  flashball: {
    label: 'Policier flashball',
    role: 'Tireur non létal à moyenne portée, repousse une file au flashball.',
  },
  fumigene: {
    label: 'Policier fumigène',
    role: 'Lanceur de fumigènes derrière pavois, masque une file et tient le barrage.',
  },
  fusil: {
    label: 'Policier fusil',
    role: "Fusilier d'appui, fusil d'assaut en travers du corps, force une file au tir.",
  },
}

function buildDefinition(id: UnitId): UnitDefinition {
  const numbers = UNIT_BALANCE[id]
  const text = UNIT_TEXT[id]
  return Object.freeze({
    id,
    label: text.label,
    role: text.role,
    budgetCost: numbers.budgetCost,
    effectifCost: numbers.effectifCost,
    requiredStat: numbers.requiredStat,
    requiredMin: numbers.requiredMin,
    maxHp: numbers.maxHp,
    rosterSize: numbers.rosterSize,
  })
}

export const UNIT_DEFINITIONS: readonly UnitDefinition[] = Object.freeze(
  UNIT_IDS.map(buildDefinition),
)

const BY_ID: Readonly<Record<UnitId, UnitDefinition>> = Object.freeze(
  Object.fromEntries(UNIT_DEFINITIONS.map((unit) => [unit.id, unit])) as Record<
    UnitId,
    UnitDefinition
  >,
)

export function unitDefinition(id: UnitId): UnitDefinition {
  return BY_ID[id]
}

/** Vrai si la statistique requise pour l'unité atteint son seuil. */
export function meetsUnitRequirement(unit: UnitDefinition, stats: PlayerStats): boolean {
  return clampStat(stats[unit.requiredStat]) >= unit.requiredMin
}

/** Raison pour laquelle une unité ne peut pas être déployée. */
export type UnitRefusal =
  | 'unite-indisponible'
  | 'prerequis'
  | 'budget-insuffisant'
  | 'effectifs-insuffisants'

/** Raison lue pour chaque motif de refus de déploiement. */
export const UNIT_REFUSAL_LABELS: Readonly<Record<UnitRefusal, string>> = {
  'unite-indisponible': 'Aucun exemplaire disponible — les PV se rétablissent avec le temps.',
  prerequis: 'Prérequis de statistique non atteint.',
  'budget-insuffisant': 'Crédits de la part épuisés.',
  'effectifs-insuffisants': 'Effectifs insuffisants.',
}

/** Libellé d'un refus de déploiement, prêt à afficher. */
export function unitRefusalLabel(refusal: UnitRefusal): string {
  return UNIT_REFUSAL_LABELS[refusal]
}

export interface UnitDeployContext {
  /** Crédits restants de la part engagée dans l'intervention. */
  readonly credits: number
  readonly stats: PlayerStats
  /** Nombre d'unités de ce type encore en état de servir (PV restants > 0). */
  readonly available: number
}

/**
 * Refus de déploiement, ou `null` si l'unité peut être engagée.
 *
 * L'ordre des contrôles est fixe : une unité épuisée, puis un prérequis non
 * atteint, puis un budget trop court, puis des effectifs trop faibles. Le
 * joueur reçoit ainsi la raison la plus structurante d'abord.
 */
export function unitRefusal(
  unit: UnitDefinition,
  context: UnitDeployContext,
): UnitRefusal | null {
  if (!Number.isFinite(context.available) || context.available <= 0) {
    return 'unite-indisponible'
  }
  if (!meetsUnitRequirement(unit, context.stats)) {
    return 'prerequis'
  }
  if (!Number.isFinite(context.credits) || context.credits < unit.budgetCost) {
    return 'budget-insuffisant'
  }
  if (clampStat(context.stats.effectifs) < unit.effectifCost) {
    return 'effectifs-insuffisants'
  }
  return null
}

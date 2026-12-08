import type { TensionLevel } from '../data/zones'
import { randomFor } from './random'
import { clampStat } from './stats'

/**
 * Tension des arrondissements.
 *
 * Deux mécaniques, une statistique chacune :
 *
 * - la confiance pilote les probabilités de changement d'état ;
 * - le renseignement pilote l'anticipation, c'est-à-dire le nombre de pas
 *   d'avance avec lequel une zone signale son prochain changement.
 *
 * Les effectifs n'interviennent pas : ce sont des moyens engagés par les
 * actions, pas un facteur de tension. Les fonctions de ce module ne reçoivent
 * d'ailleurs qu'un nombre, jamais les statistiques complètes, pour que cette
 * séparation ne puisse pas être contournée par inadvertance.
 *
 * Tout est pur et à graine fixe : une partie se rejoue à l'identique.
 */

/** Tension par zone. Une zone absente de la table est considérée au calme. */
export type TensionMap = Readonly<Record<number, TensionLevel | undefined>>

/** Cran maximum d'une zone. */
export const TENSION_MAX: TensionLevel = 3

/** Graine par défaut, figée pour que la démonstration soit reproductible. */
export const DEFAULT_SEED = 20_261_208

/** Probabilité de montée quand la confiance est nulle. */
const ESCALATION_AT_ZERO = 0.18

/** Probabilité de montée quand la confiance est pleine. */
const ESCALATION_AT_FULL = 0.06

/** Probabilité de descente quand la confiance est nulle. */
const CALM_AT_ZERO = 0.04

/** Probabilité de descente quand la confiance est pleine. */
const CALM_AT_FULL = 0.12

/** Avance maximale du signalement, en pas de 30 minutes. */
export const LEAD_MAX = 10

/** Ensemble vide partagé : évite de recréer une valeur à chaque rendu. */
export const NO_WARNINGS: ReadonlySet<number> = new Set<number>()

/** Toutes les zones au calme. */
export function createInitialTension(zoneIds: readonly number[]): TensionMap {
  const tension: Record<number, TensionLevel> = {}
  for (const id of zoneIds) {
    tension[id] = 0
  }
  return tension
}

/**
 * Probabilité qu'une zone monte d'un cran au prochain pas.
 *
 * Ne dépend que de la confiance : l'effectif ne joue pas dans l'équation, et
 * la signature d'un simple nombre le rend impossible à réintroduire.
 */
export function escalateChance(confiance: number): number {
  const ratio = clampStat(confiance) / 100
  return ESCALATION_AT_ZERO + (ESCALATION_AT_FULL - ESCALATION_AT_ZERO) * ratio
}

/** Probabilité qu'une zone descende d'un cran au prochain pas. */
export function deescalateChance(confiance: number): number {
  const ratio = clampStat(confiance) / 100
  return CALM_AT_ZERO + (CALM_AT_FULL - CALM_AT_ZERO) * ratio
}

/**
 * Un pas de simulation : chaque zone peut monter, descendre ou rester.
 *
 * Le tirage dépend du pas et de la zone, pas de l'ordre d'appel, donc le
 * résultat est indépendant du parcours et reproductible.
 */
export function tickTension(
  previous: TensionMap,
  confiance: number,
  zoneIds: readonly number[],
  tick: number,
  seed: number = DEFAULT_SEED,
): TensionMap {
  const up = escalateChance(confiance)
  const down = deescalateChance(confiance)
  const next: Record<number, TensionLevel> = {}

  for (const id of zoneIds) {
    const current = previous[id] ?? 0
    const roll = randomFor(seed, tick, id)
    let value = current

    if (roll < up) {
      value = Math.min(TENSION_MAX, current + 1) as TensionLevel
    } else if (roll > 1 - down) {
      value = Math.max(0, current - 1) as TensionLevel
    }

    next[id] = value
  }

  return next
}

/**
 * Tension après `ticks` pas, depuis le calme initial.
 *
 * On replie depuis zéro à chaque appel plutôt que d'accumuler un état : le
 * résultat ne dépend que du nombre de pas, ce qui rend un saut d'une heure ou
 * un rendu supplémentaire strictement sans effet.
 */
export function tensionAt(
  ticks: number,
  zoneIds: readonly number[],
  confiance: number,
  seed: number = DEFAULT_SEED,
): TensionMap {
  const steps = Math.max(0, Math.floor(ticks))
  let current = createInitialTension(zoneIds)

  for (let tick = 0; tick < steps; tick += 1) {
    current = tickTension(current, confiance, zoneIds, tick, seed)
  }

  return current
}

/**
 * Nombre de pas d'avance avec lequel une zone signale son prochain changement.
 *
 * C'est le seul effet du renseignement : mieux informé, on voit venir plus tôt.
 * À zéro, aucune annonce ; au maximum, dix pas, soit cinq heures de jeu.
 */
export function leadTicks(renseignement: number): number {
  const ratio = clampStat(renseignement) / 100
  return Math.min(LEAD_MAX, Math.round(ratio * LEAD_MAX))
}

/**
 * Premier changement d'état de chaque zone, exprimé en nombre de pas.
 *
 * `null` quand aucun changement n'intervient dans l'horizon. On avance pour
 * toutes les zones à la fois : le coût est linéaire en horizon, et non
 * quadratique zone par zone.
 */
export function nextChanges(
  tension: TensionMap,
  confiance: number,
  zoneIds: readonly number[],
  fromTick: number,
  horizon: number = LEAD_MAX,
  seed: number = DEFAULT_SEED,
): Record<number, number | null> {
  const result: Record<number, number | null> = {}
  const pending = new Set<number>()

  for (const id of zoneIds) {
    result[id] = null
    pending.add(id)
  }

  const steps = Math.max(0, Math.floor(horizon))
  let current = tension

  for (let step = 1; step <= steps && pending.size > 0; step += 1) {
    current = tickTension(current, confiance, zoneIds, fromTick + step - 1, seed)
    for (const id of pending) {
      if ((current[id] ?? 0) !== (tension[id] ?? 0)) {
        result[id] = step
        pending.delete(id)
      }
    }
  }

  return result
}

/** Zones dont le prochain changement est assez proche pour être annoncé. */
export function warnedZones(
  offsets: Record<number, number | null>,
  renseignement: number,
): ReadonlySet<number> {
  const lead = leadTicks(renseignement)
  if (lead <= 0) {
    return NO_WARNINGS
  }

  const warned = new Set<number>()
  for (const [key, offset] of Object.entries(offsets)) {
    if (offset !== null && offset <= lead) {
      warned.add(Number(key))
    }
  }
  return warned
}

/**
 * Effets d'une intervention terminée sur la partie.
 *
 * Une intervention qui se termine laisse une trace : elle modifie la confiance,
 * calme ou chauffe la zone visée (et ses voisines pour un contrôle réussi),
 * réécrit les PV des unités engagées, et s'inscrit au journal. C'est ce
 * journal qui alimente la réactivité du score et les effets datés rejoués par la
 * simulation (`tensionShifts` → `replayTension`).
 *
 * Tout est pur : `resolveIntervention` rend un nouvel état gelé, jamais de
 * mutation. La même intervention résolue deux fois produirait deux enregistrements
 * distincts ; l'interface ne l'appelle qu'une fois (voir le garde-fou d'App).
 *
 * Les valeurs réglables vivent dans `balance.ts`.
 */

import {
  INTERVENTION_CALM_NEIGHBORS,
  INTERVENTION_CALM_ZONE,
  INTERVENTION_SURGE_ZONE,
  INTERVENTION_TRUST_GAIN,
  INTERVENTION_TRUST_LOSS_ABANDON,
  INTERVENTION_TRUST_LOSS_BAVURES,
  INTERVENTION_TRUST_LOSS_POSITION,
} from './balance'
import type { InterventionOutcome, InterventionState } from './intervention'
import { setUnitHp, type Roster } from './roster'
import type { GameState } from './state'
import { clampStat, normalizeStats } from './stats'
import type { TensionShift } from './tension'

/** Trace d'une intervention terminée, conservée dans l'état de jeu. */
export interface InterventionRecord {
  /** Pas de jeu écoulé quand l'intervention s'est achevée. */
  readonly tick: number
  readonly zoneId: number
  /** La zone clignotait-elle (annoncée) à l'ouverture de l'intervention ? */
  readonly announced: boolean
  readonly outcome: InterventionOutcome
  /** Taux de réussite 0-1, renseigné seulement pour un contrôle. */
  readonly success: number | null
  /** Confiance après application de l'issue, valeur bornée. */
  readonly confiance: number
  /** Écart réellement appliqué à la confiance (plus petit si borné). */
  readonly confianceDelta: number
  /** Variation de cran par zone, appliquée au pas `tick`. */
  readonly tensionDeltas: Readonly<Record<number, number>>
}

export interface ResolvedIntervention {
  readonly state: GameState
  readonly record: InterventionRecord
}

/** Variation de confiance brute selon l'issue ; le gain est mis à l'échelle du taux. */
function trustDelta(outcome: InterventionOutcome, success: number | null): number {
  switch (outcome) {
    case 'controle':
      return Math.round(INTERVENTION_TRUST_GAIN * (success ?? 0))
    case 'position':
      return -INTERVENTION_TRUST_LOSS_POSITION
    case 'abandon':
      return -INTERVENTION_TRUST_LOSS_ABANDON
    case 'bavures':
      return -INTERVENTION_TRUST_LOSS_BAVURES
  }
}

/**
 * Variations de tension selon l'issue.
 *
 * Un contrôle calme la zone et ses voisines ; une percée (ou des bavures) chauffe
 * la zone ; un abandon ne change rien. La zone visée prime sur une voisine qui
 * porterait le même identifiant.
 */
function tensionDeltasFor(
  outcome: InterventionOutcome,
  zoneId: number,
  neighbors: readonly number[],
): Readonly<Record<number, number>> {
  const deltas: Record<number, number> = {}
  switch (outcome) {
    case 'controle':
      deltas[zoneId] = -INTERVENTION_CALM_ZONE
      for (const id of neighbors) {
        if (id !== zoneId) {
          deltas[id] = -INTERVENTION_CALM_NEIGHBORS
        }
      }
      break
    case 'position':
    case 'bavures':
      deltas[zoneId] = INTERVENTION_SURGE_ZONE
      break
    case 'abandon':
      break
  }
  return Object.freeze(deltas)
}

/**
 * Applique les effets d'une intervention terminée à l'état de jeu.
 *
 * Rend `null` si l'intervention n'est pas terminée : on ne résout qu'une issue
 * prononcée. Sinon, produit un nouvel état (confiance, dispositif, journal) et
 * l'enregistrement correspondant.
 *
 * Les PV des unités engagées sont réécrits dans le dispositif ; ceux qui ne sont
 * pas revenus à zéro restent réutilisables, les autres seront soignés avec le
 * temps de jeu.
 */
export function resolveIntervention(
  state: GameState,
  intervention: InterventionState,
  tick: number,
  announced: boolean,
  neighbors: readonly number[] = [],
): ResolvedIntervention | null {
  if (intervention.status !== 'termine' || intervention.outcome === null) {
    return null
  }

  const outcome = intervention.outcome
  const nextConfiance = clampStat(state.stats.confiance + trustDelta(outcome, intervention.success))
  const record: InterventionRecord = Object.freeze({
    tick,
    zoneId: intervention.zoneId,
    announced,
    outcome,
    success: intervention.success,
    confiance: nextConfiance,
    confianceDelta: nextConfiance - state.stats.confiance,
    tensionDeltas: tensionDeltasFor(outcome, intervention.zoneId, neighbors),
  })

  let roster: Roster = state.roster
  for (const unit of intervention.units) {
    roster = setUnitHp(roster, unit.unitId, unit.rosterIndex, unit.hp)
  }

  const nextState: GameState = Object.freeze({
    ...state,
    stats: Object.freeze(normalizeStats({ ...state.stats, confiance: nextConfiance })),
    roster,
    interventions: Object.freeze([...state.interventions, record]),
  })

  return { state: nextState, record }
}

/**
 * Effets datés à rejouer par la simulation, un par intervention terminée.
 *
 * L'ordre est celui du journal ; `replayTension` les trie de toute façon. La
 * confiance absolue de chaque effet remplace la valeur de départ à partir de son
 * pas, et ses deltas modifient la tension des zones visées.
 */
export function tensionShifts(
  records: readonly InterventionRecord[],
): readonly TensionShift[] {
  return records.map((record) =>
    Object.freeze({
      tick: record.tick,
      confiance: record.confiance,
      deltas: record.tensionDeltas,
    }),
  )
}
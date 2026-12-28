import {
  allocateShare,
  createInitialBudget,
  type Budget,
  type BudgetRefusal,
  type BudgetShare,
} from './budget'
import type { InterventionRecord } from './effects'
import { createInitialRoster, recoverRoster, type Roster } from './roster'
import { INITIAL_STATS, normalizeStats, type PlayerStats } from './stats'

/**
 * État de jeu.
 *
 * Porte les statistiques, le budget, le dispositif des unités et le journal des
 * interventions terminées de la partie. L'horloge et la tension restent dérivées
 * du temps dans leurs modules respectifs ; tout le reste du jeu lit l'état ici
 * plutôt que d'en garder une copie.
 *
 * Le journal d'interventions est la trace des actions du joueur : c'est ce qui
 * alimente la réactivité du score et les effets datés rejoués par la simulation
 * (voir `effects.ts` et `tension.ts`).
 */
export interface GameState {
  readonly stats: PlayerStats
  readonly budget: Budget
  readonly roster: Roster
  /** Interventions terminées, dans l'ordre où elles se sont achevées. */
  readonly interventions: readonly InterventionRecord[]
}

/** Résultat d'une allocation de budget pour une intervention. */
export type InterventionAllocation =
  | {
      readonly ok: true
      /** État après débit : le budget restant est réduit de la part. */
      readonly state: GameState
      /** Part débitée, à rattacher à l'intervention qui s'ouvre. */
      readonly share: BudgetShare
    }
  | {
      readonly ok: false
      /** État inchangé. */
      readonly state: GameState
      readonly reason: BudgetRefusal
    }

/**
 * État de départ, gelé.
 *
 * Le gel n'est pas décoratif : si un composant pouvait modifier les
 * statistiques ou le budget par effet de bord, la simulation cesserait d'être
 * reproductible et testable. Les évolutions produisent de nouveaux objets,
 * jamais des mutations. Un « Rejouer » repasse par ici et repart d'un budget
 * neuf.
 */
export function createInitialState(): GameState {
  return Object.freeze({
    stats: Object.freeze(normalizeStats(INITIAL_STATS)),
    budget: Object.freeze(createInitialBudget()),
    roster: createInitialRoster(),
    interventions: Object.freeze([]),
  })
}

/**
 * Dispositif au pas de simulation donné, PV rétablis.
 *
 * Le rétablissement se lit sur les pas écoulés depuis le dernier calcul, jamais
 * accumulé : un saut d'une heure ou un rendu supplémentaire est sans effet. Si
 * le dispositif est déjà à jour, l'état est rendu tel quel — la même référence,
 * pour ne pas déclencher de rendu inutile.
 */
export function recoverState(state: GameState, tick: number): GameState {
  const roster = recoverRoster(state.roster, tick)
  if (roster === state.roster) {
    return state
  }
  return Object.freeze({ ...state, roster })
}

/**
 * Alloue une part du budget restant à l'intervention qui s'ouvre.
 *
 * Le débit est immédiat et non remboursable : l'état retourné porte le budget
 * diminué, la part retournée est rattachée à l'intervention. Un refus laisse
 * l'état strictement identique.
 */
export function allocateIntervention(
  state: GameState,
  percent: number,
): InterventionAllocation {
  const allocation = allocateShare(state.budget, percent)
  if (!allocation.ok) {
    return { ok: false, state, reason: allocation.reason }
  }

  return {
    ok: true,
    share: allocation.share,
    state: Object.freeze({
      ...state,
      budget: Object.freeze(allocation.budget),
    }),
  }
}

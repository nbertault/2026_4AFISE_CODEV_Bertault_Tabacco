/**
 * Intervention sur une manifestation.
 *
 * Machine à états pure : une zone en tension ouvre une intervention, le joueur
 * engage une part de son budget, pose des unités sur un quadrillage, puis la
 * foule progresse vers la zone à défendre pendant qu'un temps interne tourne
 * — indépendant de l'horloge de la carte, qui reste gelée.
 *
 * Rien de ce module ne dépend de React ni du navigateur : chaque transition
 * rend un nouvel état gelé, et une même suite d'appels redonne exactement la
 * même intervention.
 *
 * Issues possibles :
 *
 * - `controle` : toutes les files sont contenues ; le taux de réussite vaut
 *   100 % si le contrôle est rapide, puis décroît jusqu'à un plancher > 0 ;
 * - `position` : la foule atteint la zone à défendre ;
 * - `abandon` : le joueur abandonne ;
 * - `bavures` : raison réservée, jamais produite pour l'instant.
 */

import { isHotTension, type TensionLevel } from '../data/zones'
import {
  CONTROL_FAST_TICKS,
  CONTROL_SLOW_TICKS,
  CONTROL_SUCCESS_FLOOR,
  CROWD_ADVANCE_EVERY,
  CROWD_DAMAGE_PER_TICK,
  CROWD_RESOLVE_AT_CRITICAL,
  CROWD_RESOLVE_AT_TENSION,
  CROWD_START_COLUMN,
  DEFENSE_COLUMN,
  INTERVENTION_COLUMNS,
  INTERVENTION_ROWS,
  PLACEMENT_MIN_COLUMN,
  UNIT_CONTROL_PER_TICK,
} from './balance'
import type { BudgetRefusal, BudgetShare } from './budget'
import { availableUnits, type Roster } from './roster'
import { allocateIntervention, type GameState } from './state'
import { normalizeStats } from './stats'
import { unitDefinition, unitRefusal, unitRefusalLabel, type UnitId, type UnitRefusal } from './units'

export type InterventionStatus = 'placement' | 'en-cours' | 'termine'

export type InterventionFailure = 'position' | 'abandon' | 'bavures'

export type InterventionOutcome = 'controle' | InterventionFailure

export interface CrowdLane {
  /** Colonne courante de la tête de foule. */
  readonly column: number
  /** Résistance restante avant contrôle ; zéro une fois la file contenue. */
  readonly control: number
  /** Vrai quand la file ne progresse plus et n'attaque plus. */
  readonly controlled: boolean
}

export interface PlacedUnit {
  readonly unitId: UnitId
  /** Indice de l'exemplaire du dispositif engagé. */
  readonly rosterIndex: number
  readonly row: number
  readonly col: number
  readonly hp: number
}

export interface InterventionState {
  readonly zoneId: number
  readonly tension: TensionLevel
  readonly share: BudgetShare
  /** Crédits restants de la part engagée, en euros. */
  readonly credits: number
  readonly status: InterventionStatus
  /** Pas de temps interne à l'intervention, jamais affiché tel quel. */
  readonly tick: number
  readonly lanes: readonly CrowdLane[]
  readonly units: readonly PlacedUnit[]
  readonly outcome: InterventionOutcome | null
  /** Taux de réussite 0-1, renseigné seulement après un contrôle. */
  readonly success: number | null
}

/** Seuil de tension minimal pour ouvrir une intervention. */
export function canIntervene(tension: TensionLevel): boolean {
  return isHotTension(tension)
}

/** Résistance de la foule pour un cran de tension donné. */
export function crowdResolve(tension: TensionLevel): number {
  return tension >= 3 ? CROWD_RESOLVE_AT_CRITICAL : CROWD_RESOLVE_AT_TENSION
}

function createLanes(tension: TensionLevel): readonly CrowdLane[] {
  const control = crowdResolve(tension)
  return Object.freeze(
    Array.from({ length: INTERVENTION_ROWS }, () =>
      Object.freeze({
        column: CROWD_START_COLUMN,
        control,
        controlled: false,
      }),
    ),
  )
}

function freezeIntervention(state: InterventionState): InterventionState {
  return Object.freeze(state)
}

/** Intervention neuve, en phase de placement, avec la part déjà débitée. */
export function createIntervention(
  zoneId: number,
  tension: TensionLevel,
  share: BudgetShare,
): InterventionState {
  return freezeIntervention({
    zoneId,
    tension,
    share: Object.freeze({ ...share }),
    credits: share.amount,
    status: 'placement',
    tick: 0,
    lanes: createLanes(tension),
    units: Object.freeze([]),
    outcome: null,
    success: null,
  })
}

export type OpenRefusal = 'zone-calme' | BudgetRefusal

export type OpenResult =
  | {
      readonly ok: true
      /** État de jeu après débit de la part. */
      readonly state: GameState
      readonly intervention: InterventionState
    }
  | {
      readonly ok: false
      readonly state: GameState
      readonly reason: OpenRefusal
    }

/**
 * Ouvre une intervention sur une zone chaude.
 *
 * La part du budget est débitée immédiatement par `allocateIntervention`, puis
 * rattachée à l'intervention comme crédits disponibles pour poser des unités.
 * Une zone calme est refusée sans rien débiter.
 */
export function openIntervention(
  state: GameState,
  zoneId: number,
  tension: TensionLevel,
  percent: number,
): OpenResult {
  if (!canIntervene(tension)) {
    return { ok: false, state, reason: 'zone-calme' }
  }
  const allocation = allocateIntervention(state, percent)
  if (!allocation.ok) {
    return { ok: false, state, reason: allocation.reason }
  }
  return {
    ok: true,
    state: allocation.state,
    intervention: createIntervention(zoneId, tension, allocation.share),
  }
}

/** Vrai si la case appartient à la zone de placement du quadrillage. */
export function isPlacementCell(row: number, col: number): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < INTERVENTION_ROWS &&
    col >= PLACEMENT_MIN_COLUMN &&
    col < DEFENSE_COLUMN
  )
}

export type PlaceRefusal =
  | UnitRefusal
  | 'hors-phase'
  | 'hors-grille'
  | 'hors-zone'
  | 'case-occupee'

export type PlaceResult =
  | {
      readonly ok: true
      readonly state: GameState
      readonly intervention: InterventionState
    }
  | {
      readonly ok: false
      readonly state: GameState
      readonly intervention: InterventionState
      readonly reason: PlaceRefusal
    }

function freeRosterIndexes(
  roster: Roster,
  unitId: UnitId,
  placed: readonly PlacedUnit[],
): number[] {
  const used = new Set(
    placed.filter((unit) => unit.unitId === unitId).map((unit) => unit.rosterIndex),
  )
  const list = roster.units[unitId] ?? []
  const free: number[] = []
  list.forEach((hp, index) => {
    if (hp > 0 && !used.has(index)) {
      free.push(index)
    }
  })
  return free
}

/**
 * Pose une unité sur le quadrillage, en phase de placement seulement.
 *
 * Le coût en euros est prélevé sur les crédits de la part ; le coût en
 * effectifs, sur la statistique. L'exemplaire déployé est le premier du
 * dispositif qui soit disponible et pas déjà engagé, avec ses PV courants.
 */
export function placeUnit(
  state: GameState,
  intervention: InterventionState,
  unitId: UnitId,
  row: number,
  col: number,
): PlaceResult {
  const refuse = (
    reason: PlaceRefusal,
  ): PlaceResult => ({ ok: false, state, intervention, reason })

  if (intervention.status !== 'placement') {
    return refuse('hors-phase')
  }
  if (
    !Number.isInteger(row) ||
    !Number.isInteger(col) ||
    row < 0 ||
    row >= INTERVENTION_ROWS ||
    col < 0 ||
    col >= INTERVENTION_COLUMNS
  ) {
    return refuse('hors-grille')
  }
  if (!isPlacementCell(row, col)) {
    return refuse('hors-zone')
  }
  if (intervention.units.some((unit) => unit.row === row && unit.col === col)) {
    return refuse('case-occupee')
  }

  const unit = unitDefinition(unitId)
  const free = freeRosterIndexes(state.roster, unitId, intervention.units)
  const refusal = unitRefusal(unit, {
    credits: intervention.credits,
    stats: state.stats,
    available: free.length,
  })
  if (refusal !== null) {
    return refuse(refusal)
  }

  const rosterIndex = free[0]
  const hp = state.roster.units[unitId][rosterIndex]
  const nextStats = Object.freeze(
    normalizeStats({
      ...state.stats,
      effectifs: state.stats.effectifs - unit.effectifCost,
    }),
  )
  const nextState: GameState = Object.freeze({ ...state, stats: nextStats })
  const nextIntervention = freezeIntervention({
    ...intervention,
    credits: intervention.credits - unit.budgetCost,
    units: Object.freeze([
      ...intervention.units,
      Object.freeze({ unitId, rosterIndex, row, col, hp }),
    ]),
  })

  return { ok: true, state: nextState, intervention: nextIntervention }
}

/** Passe de la phase de placement au déroulement. */
export function startIntervention(intervention: InterventionState): InterventionState {
  if (intervention.status !== 'placement') {
    return intervention
  }
  return freezeIntervention({ ...intervention, status: 'en-cours' })
}

/** Le joueur abandonne : l'intervention se termine sans contrôle. */
export function abandonIntervention(intervention: InterventionState): InterventionState {
  if (intervention.status === 'termine') {
    return intervention
  }
  return freezeIntervention({
    ...intervention,
    status: 'termine',
    outcome: 'abandon',
    success: null,
  })
}

/**
 * Taux de réussite d'un contrôle obtenu en `ticks` pas internes.
 *
 * 100 % tant que le contrôle tient en `CONTROL_FAST_TICKS` pas ou moins, puis
 * décroissance linéaire jusqu'au plancher `CONTROL_SUCCESS_FLOOR`, atteint à
 * `CONTROL_SLOW_TICKS` et jamais franchi.
 */
export function successRate(ticks: number): number {
  const safe = Number.isFinite(ticks) ? Math.max(0, Math.floor(ticks)) : 0
  if (safe <= CONTROL_FAST_TICKS) {
    return 1
  }
  const span = CONTROL_SLOW_TICKS - CONTROL_FAST_TICKS
  if (span <= 0) {
    return CONTROL_SUCCESS_FLOOR
  }
  const decay = Math.min(1, (safe - CONTROL_FAST_TICKS) / span)
  const rate = 1 - (1 - CONTROL_SUCCESS_FLOOR) * decay
  return Math.min(1, Math.max(CONTROL_SUCCESS_FLOOR, rate))
}

interface MutableLane {
  column: number
  control: number
  controlled: boolean
}

interface MutableUnit {
  unitId: UnitId
  rosterIndex: number
  row: number
  col: number
  hp: number
}

/**
 * Un pas du temps interne de l'intervention.
 *
 * Pour chaque file non contenue : si une unité vivante de la file est au
 * contact (au plus une case devant la tête de foule), la foule s'arrête et
 * frappe l'unité de tête pendant que toutes les unités de la file travaillent
 * à la contenir ; sinon la foule avance d'une case tous les
 * `CROWD_ADVANCE_EVERY` pas. Atteindre la colonne de défense fait échouer
 * l'intervention en `position` ; contenir toutes les files la termine en
 * `controle`, avec son taux de réussite.
 *
 * Hors phase de déroulement, l'intervention est rendue telle quelle.
 */
export function tickIntervention(intervention: InterventionState): InterventionState {
  if (intervention.status !== 'en-cours') {
    return intervention
  }

  const tick = intervention.tick + 1
  const lanes: MutableLane[] = intervention.lanes.map((lane) => ({ ...lane }))
  const units: MutableUnit[] = intervention.units.map((unit) => ({ ...unit }))
  let breached = false

  for (let row = 0; row < lanes.length; row += 1) {
    const lane = lanes[row]
    if (lane.controlled) {
      continue
    }

    const ahead = units
      .filter((unit) => unit.row === row && unit.hp > 0 && unit.col > lane.column)
      .sort((a, b) => a.col - b.col)
    const front = ahead[0]
    const inContact = front !== undefined && front.col <= lane.column + 1

    if (inContact) {
      const power = ahead.reduce(
        (total, unit) => total + UNIT_CONTROL_PER_TICK[unit.unitId],
        0,
      )
      lane.control = Math.max(0, lane.control - power)
      if (lane.control <= 0) {
        lane.controlled = true
      } else {
        front.hp = Math.max(0, front.hp - CROWD_DAMAGE_PER_TICK)
      }
    } else if (tick % CROWD_ADVANCE_EVERY === 0) {
      lane.column += 1
      if (lane.column >= DEFENSE_COLUMN) {
        lane.column = DEFENSE_COLUMN
        breached = true
      }
    }
  }

  let status: InterventionStatus = 'en-cours'
  let outcome: InterventionOutcome | null = null
  let success: number | null = null

  if (breached) {
    status = 'termine'
    outcome = 'position'
  } else if (lanes.every((lane) => lane.controlled)) {
    status = 'termine'
    outcome = 'controle'
    success = successRate(tick)
  }

  return freezeIntervention({
    ...intervention,
    status,
    tick,
    lanes: Object.freeze(lanes.map((lane) => Object.freeze(lane))),
    units: Object.freeze(units.map((unit) => Object.freeze(unit))),
    outcome,
    success,
  })
}

/** Nombre d'unités du dispositif encore disponibles pour cette intervention. */
export function remainingAvailable(
  roster: Roster,
  intervention: InterventionState,
  unitId: UnitId,
): number {
  const total = availableUnits(roster, unitId)
  const placed = intervention.units.filter((unit) => unit.unitId === unitId).length
  return Math.max(0, total - placed)
}

/* ---------- Libellés d'interface ---------- */

/** Phase de l'intervention, lue par le joueur. */
export function phaseLabel(status: InterventionStatus): string {
  switch (status) {
    case 'placement':
      return 'Placement'
    case 'en-cours':
      return 'Intervention en cours'
    case 'termine':
      return 'Bilan'
  }
}

/** Titre de l'issue, écrit en clair. */
export function outcomeTitle(outcome: InterventionOutcome): string {
  switch (outcome) {
    case 'controle':
      return 'Manifestation contenue'
    case 'position':
      return 'La foule a atteint la zone à défendre'
    case 'abandon':
      return 'Intervention abandonnée'
    case 'bavures':
      return 'Bavures'
  }
}

/** Note de l'issue : ce qui s'est passé, et ce que la partie en retient. */
export function outcomeNote(outcome: InterventionOutcome): string {
  switch (outcome) {
    case 'controle':
      return 'Les files sont contenues. La zone et ses voisines respirent.'
    case 'position':
      return 'La foule a franchi le barrage. La zone monte d\'un cran.'
    case 'abandon':
      return 'Vous avez rebroussé chemin : la part engagée est perdue, la tension ne bouge pas.'
    case 'bavures':
      return 'Des bavures ont été constatées. La confiance en prend un coup.'
  }
}

/** Refus d'ouverture d'une intervention, tous les motifs confondus. */
export function openRefusalLabel(reason: OpenRefusal): string {
  switch (reason) {
    case 'zone-calme':
      return 'Zone retombée : la manifestation est finie, rien à contenir.'
    case 'palier-inconnu':
      return 'Palier inconnu : choisissez une part proposée.'
    case 'solde-insuffisant':
      return 'Solde insuffisant : cette part ne tient plus dans le budget restant.'
  }
}

/** Refus de placement, tous les motifs confondus, prêt à afficher. */
export function placeRefusalLabel(reason: PlaceRefusal): string {
  switch (reason) {
    case 'hors-phase':
      // Valable en déroulement comme au bilan : le placement est simplement clos.
      return 'Placement clos : plus d\'unité à poser.'
    case 'hors-grille':
      return 'Hors du quadrillage.'
    case 'hors-zone':
      return 'Hors de la zone de placement : ni l\'approche, ni la défense.'
    case 'case-occupee':
      return 'Case déjà tenue par une autre unité.'
    default:
      return unitRefusalLabel(reason)
  }
}

/** Taux de réussite en pourcentage entier, « 82 % » ; tiret si non renseigné. */
export function formatSuccessRate(success: number | null): string {
  if (success === null || !Number.isFinite(success)) {
    return '—'
  }
  return `${Math.round(success * 100)}\u00a0%`
}

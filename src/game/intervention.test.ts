import { describe, expect, it } from 'vitest'
import type { TensionLevel } from '../data/zones'
import {
  CONTROL_FAST_TICKS,
  CONTROL_SUCCESS_FLOOR,
  CONTROL_SLOW_TICKS,
  DEFENSE_COLUMN,
} from './balance'
import {
  abandonIntervention,
  canIntervene,
  createIntervention,
  crowdResolve,
  isPlacementCell,
  openIntervention,
  openRefusalLabel,
  placeUnit,
  remainingAvailable,
  startIntervention,
  successRate,
  tickIntervention,
  type InterventionState,
} from './intervention'
import { createInitialState, type GameState } from './state'

function open(percent = 50, tension: TensionLevel = 2): {
  state: GameState
  intervention: InterventionState
} {
  const result = openIntervention(createInitialState(), 5, tension, percent)
  if (!result.ok) {
    throw new Error(`ouverture refusée : ${result.reason}`)
  }
  return { state: result.state, intervention: result.intervention }
}

/** Isole la file 0 en déclarant les autres déjà contenues. */
function onlyRowZero(intervention: InterventionState): InterventionState {
  return {
    ...intervention,
    lanes: intervention.lanes.map((lane, index) =>
      index === 0 ? lane : Object.freeze({ ...lane, control: 0, controlled: true }),
    ),
  }
}

function runUntilDone(intervention: InterventionState): InterventionState {
  let current = startIntervention(intervention)
  let guard = 0
  while (current.status === 'en-cours' && guard < 200) {
    current = tickIntervention(current)
    guard += 1
  }
  return current
}

describe('ouverture d’une intervention', () => {
  it('n’ouvre pas sur une zone calme', () => {
    for (const tension of [0, 1] as const) {
      expect(canIntervene(tension)).toBe(false)
      const state = createInitialState()
      const result = openIntervention(state, 5, tension, 25)
      expect(result.ok).toBe(false)
      if (result.ok) {
        continue
      }
      expect(result.reason).toBe('zone-calme')
      expect(result.state).toBe(state)
      expect(state.budget.remaining).toBe(100)
    }
  })

  it('débite la part et la rattache comme crédits', () => {
    const state = createInitialState()
    const result = openIntervention(state, 11, 2, 25)
    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.state.budget.remaining).toBe(75)
    expect(result.intervention.zoneId).toBe(11)
    expect(result.intervention.share).toEqual({ percent: 25, amount: 25 })
    expect(result.intervention.credits).toBe(25)
    expect(result.intervention.status).toBe('placement')
    expect(result.intervention.outcome).toBeNull()
    expect(result.intervention.lanes).toHaveLength(3)
    expect(result.intervention.lanes.every((lane) => lane.control === 100)).toBe(true)
    expect(Object.isFrozen(result.intervention)).toBe(true)
    expect(Object.isFrozen(result.intervention.share)).toBe(true)
  })

  it('adapte la résistance de la foule au cran critique', () => {
    expect(crowdResolve(2)).toBe(100)
    expect(crowdResolve(3)).toBe(140)
    const { intervention } = open(25, 3)
    expect(intervention.lanes.every((lane) => lane.control === 140)).toBe(true)
  })

  it('propage le refus du budget sans ouvrir d’intervention', () => {
    const state = createInitialState()
    const result = openIntervention(state, 5, 2, 10)
    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.reason).toBe('palier-inconnu')
    expect(result.state).toBe(state)
  })

  it('accepte le palier zéro sans crédit pour poser une unité', () => {
    const opened = open(0)
    expect(opened.intervention.credits).toBe(0)
    const placed = placeUnit(opened.state, opened.intervention, 'flashball', 0, 2)
    expect(placed.ok).toBe(false)
    if (!placed.ok) {
      expect(placed.reason).toBe('budget-insuffisant')
    }
  })
})

describe('refus d’ouverture, lisibles', () => {
  it('explique chaque motif sans jargon', () => {
    expect(openRefusalLabel('zone-calme')).toContain('retombée')
    expect(openRefusalLabel('palier-inconnu')).toContain('Palier inconnu')
    expect(openRefusalLabel('solde-insuffisant')).toContain('Solde insuffisant')
  })

  it('couvre tous les motifs renvoyés par openIntervention', () => {
    const calm = openIntervention(createInitialState(), 5, 0, 25)
    const unknown = openIntervention(createInitialState(), 5, 2, 10)
    const poor = openIntervention(
      { ...createInitialState(), budget: { total: 100, remaining: 1 } },
      5,
      2,
      25,
    )
    expect(calm.ok).toBe(false)
    expect(unknown.ok).toBe(false)
    expect(poor.ok).toBe(false)
    if (calm.ok || unknown.ok || poor.ok) {
      return
    }
    for (const reason of [calm.reason, unknown.reason, poor.reason]) {
      expect(openRefusalLabel(reason).length).toBeGreaterThan(10)
    }
  })
})

describe('quadrillage de placement', () => {
  it('déclare la zone de placement entre l’approche et la défense', () => {
    for (let row = 0; row < 3; row += 1) {
      expect(isPlacementCell(row, 2)).toBe(true)
      expect(isPlacementCell(row, 3)).toBe(true)
      expect(isPlacementCell(row, 0)).toBe(false)
      expect(isPlacementCell(row, 1)).toBe(false)
      expect(isPlacementCell(row, DEFENSE_COLUMN)).toBe(false)
    }
    expect(isPlacementCell(3, 2)).toBe(false)
    expect(isPlacementCell(-1, 2)).toBe(false)
    expect(isPlacementCell(1.5, 2)).toBe(false)
  })

  it('pose une unité, débite les crédits et les effectifs', () => {
    const { state, intervention } = open()
    const result = placeUnit(state, intervention, 'flashball', 0, 2)
    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.intervention.credits).toBe(50 - 3)
    expect(result.state.stats.effectifs).toBe(100 - 4)
    expect(result.state.budget).toBe(state.budget)
    expect(result.intervention.units).toHaveLength(1)
    expect(result.intervention.units[0]).toMatchObject({
      unitId: 'flashball',
      rosterIndex: 0,
      row: 0,
      col: 2,
      hp: 100,
    })
    expect(Object.isFrozen(result.intervention.units[0])).toBe(true)
    expect(Object.isFrozen(result.state.stats)).toBe(true)
    expect(intervention.units).toHaveLength(0)
  })

  it('engage deux exemplaires distincts puis refuse le troisième', () => {
    const opened = open()
    const first = placeUnit(opened.state, opened.intervention, 'flashball', 0, 2)
    expect(first.ok).toBe(true)
    if (!first.ok) {
      return
    }
    const second = placeUnit(first.state, first.intervention, 'flashball', 1, 2)
    expect(second.ok).toBe(true)
    if (!second.ok) {
      return
    }
    expect(second.intervention.units.map((unit) => unit.rosterIndex)).toEqual([0, 1])
    const third = placeUnit(second.state, second.intervention, 'flashball', 2, 2)
    expect(third.ok).toBe(false)
    if (!third.ok) {
      expect(third.reason).toBe('unite-indisponible')
    }
  })

  it('refuse hors phase, hors grille, hors zone et case occupée', () => {
    const { state, intervention } = open()
    const running = startIntervention(intervention)
    const horsPhase = placeUnit(state, running, 'flashball', 0, 2)
    expect(horsPhase.ok).toBe(false)
    if (!horsPhase.ok) {
      expect(horsPhase.reason).toBe('hors-phase')
      expect(horsPhase.state).toBe(state)
      expect(horsPhase.intervention).toBe(running)
    }

    const horsGrille = placeUnit(state, intervention, 'flashball', 3, 2)
    expect(!horsGrille.ok && horsGrille.reason).toBe('hors-grille')

    const horsZone = placeUnit(state, intervention, 'flashball', 0, 1)
    expect(!horsZone.ok && horsZone.reason).toBe('hors-zone')

    const defense = placeUnit(state, intervention, 'flashball', 0, DEFENSE_COLUMN)
    expect(!defense.ok && defense.reason).toBe('hors-zone')

    const placed = placeUnit(state, intervention, 'flashball', 0, 2)
    expect(placed.ok).toBe(true)
    if (!placed.ok) {
      return
    }
    const occupied = placeUnit(placed.state, placed.intervention, 'fumigene', 0, 2)
    expect(!occupied.ok && occupied.reason).toBe('case-occupee')
  })

  it('refuse une unité dont le prérequis n’est pas atteint', () => {
    const { state, intervention } = open()
    const lowConfiance: GameState = {
      ...state,
      stats: { ...state.stats, confiance: 20 },
    }
    const flashball = placeUnit(lowConfiance, intervention, 'flashball', 0, 2)
    expect(!flashball.ok && flashball.reason).toBe('prerequis')
    const fusil = placeUnit(lowConfiance, intervention, 'fusil', 0, 2)
    expect(fusil.ok).toBe(true)

    const lowRenseignement: GameState = {
      ...state,
      stats: { ...state.stats, renseignement: 10 },
    }
    const fusilLocked = placeUnit(lowRenseignement, intervention, 'fusil', 0, 2)
    expect(!fusilLocked.ok && fusilLocked.reason).toBe('prerequis')
  })

  it('refuse quand les crédits de la part ne suffisent plus', () => {
    const opened = open(12.5)
    const first = placeUnit(opened.state, opened.intervention, 'fumigene', 0, 2)
    expect(first.ok).toBe(true)
    if (!first.ok) {
      return
    }
    expect(first.intervention.credits).toBe(8)
    const second = placeUnit(first.state, first.intervention, 'flashball', 1, 2)
    expect(second.ok).toBe(true)
    if (!second.ok) {
      return
    }
    expect(second.intervention.credits).toBe(5)
    const third = placeUnit(second.state, second.intervention, 'fusil', 2, 2)
    expect(third.ok).toBe(false)
    if (!third.ok) {
      expect(third.reason).toBe('budget-insuffisant')
      expect(third.state).toBe(second.state)
      expect(third.intervention).toBe(second.intervention)
    }
  })

  it('refuse quand les effectifs ne suffisent plus', () => {
    const { state, intervention } = open()
    const low: GameState = {
      ...state,
      stats: { ...state.stats, effectifs: 3 },
    }
    const result = placeUnit(low, intervention, 'flashball', 0, 2)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('effectifs-insuffisants')
    }
  })

  it('décompte les exemplaires encore disponibles', () => {
    const { state, intervention } = open()
    expect(remainingAvailable(state.roster, intervention, 'flashball')).toBe(2)
    const placed = placeUnit(state, intervention, 'flashball', 0, 2)
    if (!placed.ok) {
      return
    }
    expect(remainingAvailable(placed.state.roster, placed.intervention, 'flashball')).toBe(1)
    expect(remainingAvailable(placed.state.roster, placed.intervention, 'fusil')).toBe(1)
  })
})

describe('déroulement de l’intervention', () => {
  it('ne fait rien hors phase de déroulement', () => {
    const { intervention } = open()
    expect(tickIntervention(intervention)).toBe(intervention)
    const finished = abandonIntervention(intervention)
    expect(tickIntervention(finished)).toBe(finished)
  })

  it('fait avancer la foule vers la défense quand rien ne la bloque', () => {
    const { intervention } = open()
    const running = startIntervention(intervention)
    expect(running.status).toBe('en-cours')

    const first = tickIntervention(running)
    expect(first.tick).toBe(1)
    expect(first.lanes[0].column).toBe(0)

    const second = tickIntervention(first)
    expect(second.lanes[0].column).toBe(1)

    const third = tickIntervention(second)
    expect(third.lanes[0].column).toBe(1)

    let current = third
    for (let index = 0; index < 5; index += 1) {
      current = tickIntervention(current)
    }
    expect(current.status).toBe('termine')
    expect(current.outcome).toBe('position')
    expect(current.success).toBeNull()
    expect(current.lanes.every((lane) => lane.column === DEFENSE_COLUMN)).toBe(true)
  })

  it('bloque la foule au contact, l’use et la contient', () => {
    const { state, intervention } = open()
    const placed = placeUnit(state, intervention, 'flashball', 0, 2)
    if (!placed.ok) {
      return
    }
    let current = startIntervention(placed.intervention)
    current = onlyRowZero(current)

    const tick1 = tickIntervention(current)
    expect(tick1.lanes[0].column).toBe(0)
    const tick2 = tickIntervention(tick1)
    expect(tick2.lanes[0].column).toBe(1)
    const tick3 = tickIntervention(tick2)
    expect(tick3.lanes[0].column).toBe(1)
    expect(tick3.lanes[0].control).toBe(90)
    expect(tick3.units[0].hp).toBe(96)

    let done = tick3
    while (done.status === 'en-cours') {
      done = tickIntervention(done)
    }
    expect(done.outcome).toBe('controle')
    expect(done.lanes[0].controlled).toBe(true)
    expect(done.units[0].hp).toBeGreaterThan(0)
    expect(done.success).toBe(successRate(done.tick))
    expect(done.success).toBeGreaterThan(CONTROL_SUCCESS_FLOOR)
  })

  it('termine en position quand la foule franchit l’unité détruite', () => {
    const { state, intervention } = open()
    const placed = placeUnit(state, intervention, 'flashball', 0, 2)
    if (!placed.ok) {
      return
    }
    const fragile: InterventionState = {
      ...placed.intervention,
      units: placed.intervention.units.map((unit) => ({ ...unit, hp: 4 })),
    }
    const done = runUntilDone(onlyRowZero(fragile))
    expect(done.outcome).toBe('position')
    expect(done.units[0].hp).toBe(0)
  })

  it('cumule le contrôle des unités d’une même file', () => {
    const { state, intervention } = open()
    const first = placeUnit(state, intervention, 'flashball', 0, 3)
    if (!first.ok) {
      return
    }
    const second = placeUnit(first.state, first.intervention, 'fusil', 0, 2)
    if (!second.ok) {
      return
    }
    let current = onlyRowZero(startIntervention(second.intervention))
    // La foule avance jusqu'au contact de l'unité la plus proche (colonne 2).
    for (let index = 0; index < 3; index += 1) {
      current = tickIntervention(current)
    }
    // Contact au pas 2 (colonne 1), puissance 10 + 14 = 24 : 100 - 24 = 76.
    expect(current.lanes[0].control).toBe(76)
    // Seule l'unité de tête, au contact, prend les dégâts.
    expect(current.units[1].hp).toBe(110 - 4)
    expect(current.units[0].hp).toBe(100)
  })

  it('contient les trois files avec trois unités', () => {
    const { state, intervention } = open()
    const a = placeUnit(state, intervention, 'flashball', 0, 3)
    if (!a.ok) {
      return
    }
    const b = placeUnit(a.state, a.intervention, 'fumigene', 1, 3)
    if (!b.ok) {
      return
    }
    const c = placeUnit(b.state, b.intervention, 'fusil', 2, 3)
    if (!c.ok) {
      return
    }
    const done = runUntilDone(c.intervention)
    expect(done.status).toBe('termine')
    expect(done.outcome).toBe('controle')
    expect(done.lanes.every((lane) => lane.controlled)).toBe(true)
    expect(done.success).toBe(successRate(done.tick))
    expect(done.success).not.toBeNull()
    expect(done.success ?? 0).toBeLessThanOrEqual(1)
    expect(done.success ?? 0).toBeGreaterThan(0)
  })

  it('abandonne depuis le placement ou le déroulement', () => {
    const { intervention } = open()
    const fromPlacement = abandonIntervention(intervention)
    expect(fromPlacement.status).toBe('termine')
    expect(fromPlacement.outcome).toBe('abandon')
    expect(fromPlacement.success).toBeNull()
    expect(abandonIntervention(fromPlacement)).toBe(fromPlacement)

    const running = startIntervention(intervention)
    const fromRunning = abandonIntervention(running)
    expect(fromRunning.outcome).toBe('abandon')
  })
})

describe('taux de réussite', () => {
  it('vaut 100 % si le contrôle tient dans le temps rapide', () => {
    expect(successRate(0)).toBe(1)
    expect(successRate(CONTROL_FAST_TICKS)).toBe(1)
    expect(successRate(-5)).toBe(1)
  })

  it('décroît ensuite jusqu’au plancher, sans jamais le franchir', () => {
    const middle = successRate(CONTROL_FAST_TICKS + 1)
    expect(middle).toBeLessThan(1)
    expect(middle).toBeGreaterThan(CONTROL_SUCCESS_FLOOR)
    expect(successRate(CONTROL_SLOW_TICKS)).toBeCloseTo(CONTROL_SUCCESS_FLOOR, 10)
    expect(successRate(CONTROL_SLOW_TICKS + 100)).toBe(CONTROL_SUCCESS_FLOOR)
    expect(CONTROL_SUCCESS_FLOOR).toBeGreaterThan(0)
  })
})

describe('création directe', () => {
  it('gèle la part et reste reproductible', () => {
    const first = createIntervention(3, 2, { percent: 25, amount: 25 })
    const second = createIntervention(3, 2, { percent: 25, amount: 25 })
    expect(first).toEqual(second)
    expect(first.credits).toBe(25)
    expect(Object.isFrozen(first.lanes[0])).toBe(true)
    expect(Object.isFrozen(first.units)).toBe(true)
  })
})

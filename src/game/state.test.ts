import { describe, expect, it } from 'vitest'
import { INITIAL_BUDGET, UNIT_RECOVERY_PER_TICK } from './balance'
import { setUnitHp } from './roster'
import { allocateIntervention, createInitialState, recoverState, type GameState } from './state'

describe('état de jeu', () => {
  it('part des statistiques initiales', () => {
    expect(createInitialState().stats).toEqual({
      effectifs: 100,
      confiance: 50,
      renseignement: 25,
    })
  })

  it('part du budget initial', () => {
    expect(createInitialState().budget).toEqual({
      total: INITIAL_BUDGET,
      remaining: INITIAL_BUDGET,
    })
  })

  it('est reproductible : deux appels donnent le même état', () => {
    expect(createInitialState()).toEqual(createInitialState())
  })

  it('ne partage aucune référence entre deux parties', () => {
    const first = createInitialState()
    const second = createInitialState()
    expect(first.stats).not.toBe(second.stats)
    expect(first.budget).not.toBe(second.budget)
    expect(first.roster).not.toBe(second.roster)
  })

  it('est gelé, état, statistiques, budget et dispositif', () => {
    const state = createInitialState()
    expect(Object.isFrozen(state)).toBe(true)
    expect(Object.isFrozen(state.stats)).toBe(true)
    expect(Object.isFrozen(state.budget)).toBe(true)
    expect(Object.isFrozen(state.roster)).toBe(true)
    expect(Object.isFrozen(state.interventions)).toBe(true)
  })

  it('part avec tout le dispositif des unités', () => {
    const state = createInitialState()
    expect(state.roster.units.flashball).toHaveLength(2)
    expect(state.roster.units.fusil).toHaveLength(1)
  })

  it('part sans intervention au journal', () => {
    expect(createInitialState().interventions).toEqual([])
  })
})

describe('rétablissement du dispositif dans l’état', () => {
  it('soigne le dispositif selon les pas écoulés', () => {
    const damaged: GameState = {
      ...createInitialState(),
      roster: setUnitHp(createInitialState().roster, 'flashball', 0, 30),
    }
    const healed = recoverState(damaged, 2)

    expect(healed.roster.units.flashball[0]).toBe(30 + 2 * UNIT_RECOVERY_PER_TICK)
    expect(healed.roster.healedAtTick).toBe(2)
    // Le reste de l'état est préservé.
    expect(healed.stats).toBe(damaged.stats)
    expect(healed.budget).toBe(damaged.budget)
    expect(healed.interventions).toBe(damaged.interventions)
  })

  it('rend l’état tel quel quand le dispositif est déjà à jour', () => {
    const state = createInitialState()
    expect(recoverState(state, 0)).toBe(state)
    expect(recoverState(state, -3)).toBe(state)
  })

  it('est gelé', () => {
    const damaged: GameState = {
      ...createInitialState(),
      roster: setUnitHp(createInitialState().roster, 'fusil', 0, 10),
    }
    const healed = recoverState(damaged, 1)
    expect(Object.isFrozen(healed)).toBe(true)
    expect(Object.isFrozen(healed.roster)).toBe(true)
  })
})

describe('allocation à une intervention', () => {
  it('débite la part choisie et la rattache à l’intervention', () => {
    const state = createInitialState()
    const result = allocateIntervention(state, 25)

    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.share).toEqual({ percent: 25, amount: 25 })
    expect(result.state.budget.total).toBe(INITIAL_BUDGET)
    expect(result.state.budget.remaining).toBe(INITIAL_BUDGET - 25)
    expect(result.state.stats).toEqual(state.stats)
    expect(result.state).not.toBe(state)
    expect(Object.isFrozen(result.state)).toBe(true)
    expect(Object.isFrozen(result.state.budget)).toBe(true)
    expect(state.budget.remaining).toBe(INITIAL_BUDGET)
  })

  it('refuse l’allocation quand le solde est insuffisant', () => {
    const state = createInitialState()
    const low = { ...state, budget: { total: INITIAL_BUDGET, remaining: 1 } }
    const result = allocateIntervention(low, 50)

    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.reason).toBe('solde-insuffisant')
    expect(result.state).toBe(low)
    expect(low.budget.remaining).toBe(1)
  })

  it('refuse un palier inconnu sans toucher à l’état', () => {
    const state = createInitialState()
    const result = allocateIntervention(state, 10)

    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.reason).toBe('palier-inconnu')
    expect(result.state).toBe(state)
  })

  it('repart d’un budget neuf après un Rejouer', () => {
    const used = allocateIntervention(createInitialState(), 50)
    expect(used.ok).toBe(true)
    if (!used.ok) {
      return
    }
    expect(used.state.budget.remaining).toBe(INITIAL_BUDGET - 50)

    const fresh = createInitialState()
    expect(fresh.budget).toEqual({
      total: INITIAL_BUDGET,
      remaining: INITIAL_BUDGET,
    })
    expect(fresh.budget).not.toBe(used.state.budget)
  })
})

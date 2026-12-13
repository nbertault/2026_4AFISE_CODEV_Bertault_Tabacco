import { describe, expect, it } from 'vitest'
import { createInitialState } from './state'

describe('état de jeu', () => {
  it('part des statistiques initiales', () => {
    expect(createInitialState().stats).toEqual({
      effectifs: 100,
      confiance: 50,
      renseignement: 25,
    })
  })

  it('est reproductible : deux appels donnent le même état', () => {
    expect(createInitialState()).toEqual(createInitialState())
  })

  it('ne partage aucune référence entre deux parties', () => {
    const first = createInitialState()
    const second = createInitialState()
    expect(first.stats).not.toBe(second.stats)
  })

  it('est gelé, état comme statistiques', () => {
    const state = createInitialState()
    expect(Object.isFrozen(state)).toBe(true)
    expect(Object.isFrozen(state.stats)).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import {
  INTERVENTION_CALM_NEIGHBORS,
  INTERVENTION_CALM_ZONE,
  INTERVENTION_SURGE_ZONE,
  INTERVENTION_TRUST_GAIN,
  INTERVENTION_TRUST_LOSS_ABANDON,
  INTERVENTION_TRUST_LOSS_BAVURES,
  INTERVENTION_TRUST_LOSS_POSITION,
  STAT_MAX,
  STAT_MIN,
} from './balance'
import { resolveIntervention, tensionShifts } from './effects'
import {
  createIntervention,
  type InterventionOutcome,
  type InterventionState,
  type PlacedUnit,
} from './intervention'
import { createInitialState, type GameState } from './state'
import { unitDefinition } from './units'

/** Intervention achevée, avec l'issue et les unités engagées de mon choix. */
function finished(
  outcome: InterventionOutcome,
  success: number | null,
  units: readonly PlacedUnit[] = [],
  zoneId = 5,
): InterventionState {
  return Object.freeze({
    ...createIntervention(zoneId, 2, { percent: 25, amount: 25 }),
    status: 'termine',
    outcome,
    success,
    units: Object.freeze(units.map((unit) => Object.freeze(unit))),
  })
}

function placed(
  unitId: PlacedUnit['unitId'],
  rosterIndex: number,
  hp: number,
  row = 0,
  col = 2,
): PlacedUnit {
  return { unitId, rosterIndex, row, col, hp }
}

describe('résolution d’une intervention', () => {
  it('ne résout qu’une issue prononcée', () => {
    const state = createInitialState()
    const placement = createIntervention(5, 2, { percent: 25, amount: 25 })
    expect(resolveIntervention(state, placement, 3, true)).toBeNull()
  })

  it('écrit au journal la zone, l’issue et le taux de réussite', () => {
    const state = createInitialState()
    const intervention = finished('controle', 0.8)
    const resolved = resolveIntervention(state, intervention, 12, true, [4, 6])

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.tick).toBe(12)
    expect(resolved.record.zoneId).toBe(5)
    expect(resolved.record.announced).toBe(true)
    expect(resolved.record.outcome).toBe('controle')
    expect(resolved.record.success).toBe(0.8)
    expect(Object.isFrozen(resolved.record)).toBe(true)
    expect(Object.isFrozen(resolved.record.tensionDeltas)).toBe(true)
  })

  it('ajoute l’enregistrement au journal sans muter l’état reçu', () => {
    const state = createInitialState()
    const resolved = resolveIntervention(state, finished('controle', 1), 4, false)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(state.interventions).toHaveLength(0)
    expect(resolved.state.interventions).toHaveLength(1)
    expect(resolved.state.interventions[0]).toBe(resolved.record)
    expect(resolved.state).not.toBe(state)
    expect(Object.isFrozen(resolved.state)).toBe(true)
  })
})

describe('effets sur la confiance', () => {
  it('gonfle la confiance d’un contrôle à hauteur du taux de réussite', () => {
    const state = createInitialState()
    const resolved = resolveIntervention(state, finished('controle', 1), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.confianceDelta).toBe(INTERVENTION_TRUST_GAIN)
    expect(resolved.state.stats.confiance).toBe(
      state.stats.confiance + INTERVENTION_TRUST_GAIN,
    )
    expect(resolved.record.confiance).toBe(resolved.state.stats.confiance)
  })

  it('met le gain à l’échelle d’un contrôle lent', () => {
    const state = createInitialState()
    const half = resolveIntervention(state, finished('controle', 0.5), 1, true)
    const slow = resolveIntervention(state, finished('controle', 0.25), 1, true)

    expect(half?.record.confianceDelta).toBe(Math.round(INTERVENTION_TRUST_GAIN * 0.5))
    expect(slow?.record.confianceDelta).toBe(Math.round(INTERVENTION_TRUST_GAIN * 0.25))
    expect(half!.record.confianceDelta).toBeGreaterThan(slow!.record.confianceDelta)
  })

  it('plafonne le gain quand la confiance est déjà haute', () => {
    const high: GameState = {
      ...createInitialState(),
      stats: { ...createInitialState().stats, confiance: STAT_MAX - 2 },
    }
    const resolved = resolveIntervention(high, finished('controle', 1), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.state.stats.confiance).toBe(STAT_MAX)
    // L'écart réel est plus petit que le gain brut : la borne a mordu.
    expect(resolved.record.confianceDelta).toBeLessThan(INTERVENTION_TRUST_GAIN)
  })

  it('perte de confiance sur une percée, un abandon, des bavures', () => {
    const state = createInitialState()
    const position = resolveIntervention(state, finished('position', null), 1, true)
    const abandon = resolveIntervention(state, finished('abandon', null), 1, true)
    const bavures = resolveIntervention(state, finished('bavures', null), 1, true)

    expect(position?.record.confianceDelta).toBe(-INTERVENTION_TRUST_LOSS_POSITION)
    expect(abandon?.record.confianceDelta).toBe(-INTERVENTION_TRUST_LOSS_ABANDON)
    expect(bavures?.record.confianceDelta).toBe(-INTERVENTION_TRUST_LOSS_BAVURES)
    expect(position!.state.stats.confiance).toBe(
      state.stats.confiance - INTERVENTION_TRUST_LOSS_POSITION,
    )
  })

  it('ne descend jamais sous zéro de confiance', () => {
    const low: GameState = {
      ...createInitialState(),
      stats: { ...createInitialState().stats, confiance: STAT_MIN + 1 },
    }
    const resolved = resolveIntervention(low, finished('bavures', null), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.state.stats.confiance).toBe(STAT_MIN)
    expect(resolved.record.confianceDelta).toBe(-1)
  })
})

describe('effets sur la tension', () => {
  it('calme la zone et ses voisines d’un contrôle réussi', () => {
    const resolved = resolveIntervention(
      createInitialState(),
      finished('controle', 1, [], 5),
      1,
      true,
      [4, 6, 11],
    )

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.tensionDeltas).toEqual({
      5: -INTERVENTION_CALM_ZONE,
      4: -INTERVENTION_CALM_NEIGHBORS,
      6: -INTERVENTION_CALM_NEIGHBORS,
      11: -INTERVENTION_CALM_NEIGHBORS,
    })
  })

  it('ne chauffe que la zone visée sur une percée', () => {
    const resolved = resolveIntervention(
      createInitialState(),
      finished('position', null, [], 5),
      1,
      true,
      [4, 6],
    )

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.tensionDeltas).toEqual({ 5: INTERVENTION_SURGE_ZONE })
  })

  it('ne touche à la tension ni sur un abandon', () => {
    const resolved = resolveIntervention(
      createInitialState(),
      finished('abandon', null, [], 5),
      1,
      true,
      [4, 6],
    )

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.tensionDeltas).toEqual({})
  })

  it('fait primer la zone visée sur une voisine qui porterait le même identifiant', () => {
    const resolved = resolveIntervention(
      createInitialState(),
      finished('controle', 1, [], 5),
      1,
      true,
      [5],
    )

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.record.tensionDeltas[5]).toBe(-INTERVENTION_CALM_ZONE)
  })
})

describe('effets sur le dispositif', () => {
  it('réécrit les PV des unités engagées, y compris les détruites', () => {
    const state = createInitialState()
    const units = [placed('flashball', 0, 40), placed('fusil', 0, 0, 1, 3)]
    const resolved = resolveIntervention(state, finished('controle', 1, units), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.state.roster.units.flashball[0]).toBe(40)
    expect(resolved.state.roster.units.fusil[0]).toBe(0)
    // Les exemplaires non engagés gardent leurs PV.
    expect(resolved.state.roster.units.flashball[1]).toBe(unitDefinition('flashball').maxHp)
  })

  it('laisse le dispositif intact quand aucune unité n’est engagée', () => {
    const state = createInitialState()
    const resolved = resolveIntervention(state, finished('abandon', null, []), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.state.roster).toBe(state.roster)
  })

  it('borne les PV réécrits entre zéro et le maximum', () => {
    const state = createInitialState()
    const max = unitDefinition('flashball').maxHp
    const units = [placed('flashball', 0, max + 50)]
    const resolved = resolveIntervention(state, finished('controle', 1, units), 1, true)

    expect(resolved).not.toBeNull()
    if (!resolved) {
      return
    }
    expect(resolved.state.roster.units.flashball[0]).toBe(max)
  })
})

describe('effets datés rejouables', () => {
  it('convertit chaque enregistrement en effet daté', () => {
    const first = resolveIntervention(
      createInitialState(),
      finished('controle', 1, [], 5),
      10,
      true,
      [4],
    )
    const second = resolveIntervention(
      first?.state ?? createInitialState(),
      finished('position', null, [], 7),
      20,
      false,
      [],
    )

    const shifts = tensionShifts([
      ...(first ? [first.record] : []),
      ...(second ? [second.record] : []),
    ])

    expect(shifts).toHaveLength(2)
    expect(shifts[0]).toEqual({
      tick: 10,
      confiance: first!.record.confiance,
      deltas: { 5: -INTERVENTION_CALM_ZONE, 4: -INTERVENTION_CALM_NEIGHBORS },
    })
    expect(shifts[1]).toEqual({
      tick: 20,
      confiance: second!.record.confiance,
      deltas: { 7: INTERVENTION_SURGE_ZONE },
    })
    expect(Object.isFrozen(shifts[0])).toBe(true)
  })

  it('rend une liste vide pour un journal vide', () => {
    expect(tensionShifts([])).toEqual([])
  })
})
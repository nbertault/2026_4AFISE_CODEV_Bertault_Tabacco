import { describe, expect, it } from 'vitest'
import { INITIAL_STATS } from './stats'
import {
  UNIT_DEFINITIONS,
  UNIT_IDS,
  meetsUnitRequirement,
  unitDefinition,
  unitRefusal,
  type UnitDeployContext,
} from './units'

const FULL: UnitDeployContext = {
  credits: 50,
  stats: INITIAL_STATS,
  available: 1,
}

describe('catalogue des unités', () => {
  it('propose trois unités fixes, sans palier', () => {
    expect(UNIT_DEFINITIONS).toHaveLength(3)
    expect(UNIT_DEFINITIONS.map((unit) => unit.id)).toEqual(['flashball', 'fumigene', 'fusil'])
  })

  it('donne un libellé, un rôle et des coûts positifs à chaque unité', () => {
    for (const unit of UNIT_DEFINITIONS) {
      expect(unit.label.length).toBeGreaterThan(0)
      expect(unit.role.length).toBeGreaterThan(0)
      expect(unit.budgetCost).toBeGreaterThan(0)
      expect(unit.effectifCost).toBeGreaterThan(0)
      expect(unit.maxHp).toBeGreaterThan(0)
      expect(unit.rosterSize).toBeGreaterThan(0)
      expect(unitDefinition(unit.id)).toBe(unit)
    }
  })

  it('range le fusil derrière les effectifs les moins nombreux', () => {
    expect(unitDefinition('fusil').rosterSize).toBeLessThan(
      unitDefinition('flashball').rosterSize,
    )
    expect(unitDefinition('fusil').budgetCost).toBeGreaterThan(
      unitDefinition('flashball').budgetCost,
    )
  })

  it('rend chaque définition gelée', () => {
    for (const unit of UNIT_DEFINITIONS) {
      expect(Object.isFrozen(unit)).toBe(true)
    }
  })
})

describe('prérequis de déploiement', () => {
  it('laisse les trois unités accessibles au départ', () => {
    for (const id of UNIT_IDS) {
      expect(meetsUnitRequirement(unitDefinition(id), INITIAL_STATS)).toBe(true)
    }
  })

  it('ferme une unité dont la statistique passe sous le seuil', () => {
    const fusil = unitDefinition('fusil')
    expect(meetsUnitRequirement(fusil, { ...INITIAL_STATS, renseignement: 24 })).toBe(false)
    expect(meetsUnitRequirement(fusil, { ...INITIAL_STATS, renseignement: 25 })).toBe(true)

    const fumigene = unitDefinition('fumigene')
    expect(meetsUnitRequirement(fumigene, { ...INITIAL_STATS, confiance: 49 })).toBe(false)
  })

  it('borne les statistiques avant de comparer', () => {
    const fumigene = unitDefinition('fumigene')
    expect(meetsUnitRequirement(fumigene, { ...INITIAL_STATS, confiance: 500 })).toBe(true)
    expect(meetsUnitRequirement(fumigene, { ...INITIAL_STATS, confiance: -5 })).toBe(false)
  })
})

describe('refus de déploiement', () => {
  it('accepte une unité quand tout est réuni', () => {
    expect(unitRefusal(unitDefinition('flashball'), FULL)).toBeNull()
  })

  it('signale l’unité épuisée d’abord', () => {
    const context = { credits: 0, stats: { ...INITIAL_STATS, confiance: 0 }, available: 0 }
    expect(unitRefusal(unitDefinition('flashball'), context)).toBe('unite-indisponible')
  })

  it('signale le prérequis non atteint', () => {
    const context = { ...FULL, stats: { ...INITIAL_STATS, confiance: 10 } }
    expect(unitRefusal(unitDefinition('flashball'), context)).toBe('prerequis')
  })

  it('signale le budget insuffisant', () => {
    const context = { ...FULL, credits: 2 }
    expect(unitRefusal(unitDefinition('flashball'), context)).toBe('budget-insuffisant')
  })

  it('signale les effectifs insuffisants', () => {
    const context = { ...FULL, stats: { ...INITIAL_STATS, effectifs: 3 } }
    expect(unitRefusal(unitDefinition('flashball'), context)).toBe('effectifs-insuffisants')
  })

  it('refuse un crédit non fini', () => {
    const context = { ...FULL, credits: Number.NaN }
    expect(unitRefusal(unitDefinition('flashball'), context)).toBe('budget-insuffisant')
  })
})

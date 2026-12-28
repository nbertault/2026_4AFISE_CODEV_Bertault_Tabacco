import { describe, expect, it } from 'vitest'
import { UNIT_RECOVERY_PER_TICK } from './balance'
import {
  availableUnits,
  createInitialRoster,
  firstAvailableIndex,
  recoverRoster,
  setUnitHp,
} from './roster'
import { UNIT_DEFINITIONS, unitDefinition } from './units'

describe('dispositif des unités', () => {
  it('crée le nombre d’exemplaires prévu, tous à plein', () => {
    const roster = createInitialRoster()
    for (const unit of UNIT_DEFINITIONS) {
      const list = roster.units[unit.id]
      expect(list).toHaveLength(unit.rosterSize)
      expect(list.every((hp) => hp === unit.maxHp)).toBe(true)
      expect(availableUnits(roster, unit.id)).toBe(unit.rosterSize)
    }
  })

  it('est gelé et reproductible', () => {
    const first = createInitialRoster()
    const second = createInitialRoster()
    expect(first).toEqual(second)
    expect(first).not.toBe(second)
    expect(Object.isFrozen(first)).toBe(true)
    expect(Object.isFrozen(first.units)).toBe(true)
    expect(Object.isFrozen(first.units.flashball)).toBe(true)
  })

  it('décompte les unités encore capables de servir', () => {
    let roster = createInitialRoster()
    roster = setUnitHp(roster, 'flashball', 0, 0)
    expect(availableUnits(roster, 'flashball')).toBe(1)
    expect(firstAvailableIndex(roster, 'flashball')).toBe(1)

    roster = setUnitHp(roster, 'flashball', 1, 0)
    expect(availableUnits(roster, 'flashball')).toBe(0)
    expect(firstAvailableIndex(roster, 'flashball')).toBeNull()
  })

  it('borne les PV entre zéro et le maximum de l’unité', () => {
    const roster = createInitialRoster()
    const max = unitDefinition('fumigene').maxHp
    expect(setUnitHp(roster, 'fumigene', 0, 999).units.fumigene[0]).toBe(max)
    expect(setUnitHp(roster, 'fumigene', 0, -50).units.fumigene[0]).toBe(0)
    expect(setUnitHp(roster, 'fumigene', 0, 33.6).units.fumigene[0]).toBe(34)
  })

  it('ignore un indice inconnu ou une valeur inchangée', () => {
    const roster = createInitialRoster()
    expect(setUnitHp(roster, 'flashball', 9, 10)).toBe(roster)
    expect(setUnitHp(roster, 'flashball', -1, 10)).toBe(roster)
    expect(setUnitHp(roster, 'flashball', 0, 100)).toBe(roster)
  })
})

describe('rétablissement des PV', () => {
  it('soigne avec les pas écoulés sans dépasser le maximum', () => {
    const damaged = setUnitHp(createInitialRoster(), 'flashball', 0, 30)
    const max = unitDefinition('flashball').maxHp

    const afterOne = recoverRoster(damaged, 1)
    expect(afterOne.units.flashball[0]).toBe(30 + UNIT_RECOVERY_PER_TICK)
    expect(afterOne.healedAtTick).toBe(1)

    const afterMany = recoverRoster(damaged, 500)
    expect(afterMany.units.flashball[0]).toBe(max)
    expect(afterMany.units.fusil[0]).toBe(unitDefinition('fusil').maxHp)
  })

  it('ne soigne pas dans le passé ni sans pas écoulé', () => {
    const damaged = setUnitHp(createInitialRoster(), 'flashball', 0, 30)
    expect(recoverRoster(damaged, 0)).toBe(damaged)
    expect(recoverRoster(damaged, -4)).toBe(damaged)
  })

  it('remet une unité hors service en état de servir après du repos', () => {
    const down = setUnitHp(createInitialRoster(), 'fusil', 0, 0)
    expect(availableUnits(down, 'fusil')).toBe(0)

    const healed = recoverRoster(down, 1)
    expect(healed.units.fusil[0]).toBe(UNIT_RECOVERY_PER_TICK)
    expect(availableUnits(healed, 'fusil')).toBe(1)
  })

  it('ne modifie pas le dispositif reçu et rend des objets gelés', () => {
    const damaged = setUnitHp(createInitialRoster(), 'flashball', 0, 30)
    const healed = recoverRoster(damaged, 2)
    expect(damaged.units.flashball[0]).toBe(30)
    expect(healed.units.flashball[0]).toBe(30 + 2 * UNIT_RECOVERY_PER_TICK)
    expect(healed).not.toBe(damaged)
    expect(Object.isFrozen(healed)).toBe(true)
    expect(Object.isFrozen(healed.units)).toBe(true)
    expect(Object.isFrozen(healed.units.flashball)).toBe(true)
  })

  it('enchaîne deux rétablissements successifs', () => {
    const damaged = setUnitHp(createInitialRoster(), 'flashball', 0, 30)
    const first = recoverRoster(damaged, 2)
    const second = recoverRoster(first, 4)
    expect(second.healedAtTick).toBe(4)
    expect(second.units.flashball[0]).toBe(30 + 4 * UNIT_RECOVERY_PER_TICK)
  })
})

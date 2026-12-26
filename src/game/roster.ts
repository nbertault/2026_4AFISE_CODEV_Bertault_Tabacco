/**
 * Dispositif des unités établies.
 *
 * Chaque unité du catalogue existe en un nombre fixe d'exemplaires, chacun avec
 * ses PV. Une unité touchée reste réutilisable, mais ses PV ne remontent qu'avec
 * le temps de jeu : le rétablissement est calculé sur les pas écoulés,
 * jamais accumulé par effet de bord. Une unité à zéro PV est indisponible
 * jusqu'à ce que le repos l'ait ramenée au-dessus de zéro.
 *
 * Le dispositif est immuable : chaque opération rend un nouvel objet gelé.
 */

import { UNIT_RECOVERY_PER_TICK } from './balance'
import { UNIT_DEFINITIONS, unitDefinition, type UnitId } from './units'

/** État des unités par type : les PV restants de chaque exemplaire. */
export interface Roster {
  readonly units: Readonly<Record<UnitId, readonly number[]>>
  /** Dernier pas de simulation pris en compte pour le rétablissement. */
  readonly healedAtTick: number
}

export function createInitialRoster(): Roster {
  const units = {} as Record<UnitId, readonly number[]>
  for (const unit of UNIT_DEFINITIONS) {
    units[unit.id] = Object.freeze(
      Array.from({ length: unit.rosterSize }, () => unit.maxHp),
    )
  }
  return Object.freeze({ units: Object.freeze(units), healedAtTick: 0 })
}

/**
 * Dispositif à un instant donné, PV rétablis selon les pas écoulés.
 *
 * La fonction ne modifie pas le dispositif reçu ; si aucun pas ne s'est écoulé
 * depuis le dernier calcul, elle rend l'objet tel quel.
 */
export function recoverRoster(roster: Roster, tick: number): Roster {
  const target = Number.isFinite(tick) ? Math.floor(tick) : roster.healedAtTick
  const elapsed = Math.max(0, target - roster.healedAtTick)
  if (elapsed === 0) {
    return roster
  }

  const healed = UNIT_RECOVERY_PER_TICK * elapsed
  const units = {} as Record<UnitId, readonly number[]>
  for (const unit of UNIT_DEFINITIONS) {
    const current = roster.units[unit.id] ?? []
    units[unit.id] = Object.freeze(
      current.map((hp) => Math.min(unit.maxHp, Math.max(0, hp) + healed)),
    )
  }
  return Object.freeze({
    units: Object.freeze(units),
    healedAtTick: Math.max(roster.healedAtTick, target),
  })
}

/** Nombre d'unités de ce type encore capables de servir. */
export function availableUnits(roster: Roster, unitId: UnitId): number {
  return (roster.units[unitId] ?? []).filter((hp) => hp > 0).length
}

/** Indice du premier exemplaire disponible, ou `null` si tous sont hors service. */
export function firstAvailableIndex(roster: Roster, unitId: UnitId): number | null {
  const list = roster.units[unitId] ?? []
  const index = list.findIndex((hp) => hp > 0)
  return index === -1 ? null : index
}

/**
 * Met les PV d'un exemplaire à jour.
 *
 * L'indice doit exister et la valeur est arrondie puis bornée entre 0 et les
 * PV maximum du type. Une valeur inchangée rend le dispositif reçu.
 */
export function setUnitHp(
  roster: Roster,
  unitId: UnitId,
  index: number,
  hp: number,
): Roster {
  const unit = unitDefinition(unitId)
  const list = roster.units[unitId] ?? []
  if (!Number.isInteger(index) || index < 0 || index >= list.length) {
    return roster
  }
  const safe = Number.isFinite(hp) ? Math.round(hp) : 0
  const next = Math.min(unit.maxHp, Math.max(0, safe))
  if (next === list[index]) {
    return roster
  }
  const copy = list.slice()
  copy[index] = next
  return Object.freeze({
    ...roster,
    units: Object.freeze({ ...roster.units, [unitId]: Object.freeze(copy) }),
  })
}

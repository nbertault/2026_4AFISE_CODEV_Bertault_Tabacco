import { describe, expect, it } from 'vitest'
import type { Zone } from '../data/zones'
import { streetNameFor } from '../data/streetNames'
import { CROWD_START_COLUMN, DEFENSE_COLUMN } from '../game/balance'
import {
  createIntervention,
  placeUnit,
  startIntervention,
  tickIntervention,
  type InterventionState,
} from '../game/intervention'
import { createInitialState } from '../game/state'
import { unitDefinition } from '../game/units'
import { buildInterventionGrid } from './grid'
import { DEG, project } from './projection'
import { renderScene } from './render'
import { buildStreetScene } from './street'

function makeZone(id: number): Zone {
  return {
    id,
    label: id === 1 ? '1er arrondissement' : `${id}e arrondissement`,
    name: 'Test',
    centroid: [48.85, 2.35],
    surfaceHa: 100 + id * 25,
    tension: 2,
  }
}

const CAMERA = { yaw: 19 * DEG, elevation: 34 * DEG }

function sceneFor(zoneId = 15) {
  return buildStreetScene(makeZone(zoneId), streetNameFor(zoneId))
}

function share(): { percent: 25; amount: 25 } {
  return { percent: 25, amount: 25 }
}

function placement(): InterventionState {
  return createIntervention(15, 2, share())
}

function centerOf(scene: ReturnType<typeof buildStreetScene>, row: number, col: number) {
  const grid = buildInterventionGrid(scene)
  const cell = grid.cells.find((candidate) => candidate.row === row && candidate.col === col)
  if (cell === undefined) {
    throw new Error(`case ${row}-${col} absente du quadrillage`)
  }
  return project(
    { x: (cell.x0 + cell.x1) / 2, y: (cell.y0 + cell.y1) / 2, z: 0 },
    CAMERA,
  )
}

describe('jetons d’intervention dans le diorama', () => {
  it('ne dessine aucun jeton hors intervention', () => {
    expect(renderScene(sceneFor(), CAMERA).actors).toEqual([])
  })

  it('pose une tête de foule par file, à la colonne de départ', () => {
    const scene = sceneFor()
    const actors = renderScene(scene, CAMERA, placement()).actors
    const crowd = actors.filter((actor) => actor.kind === 'crowd')

    expect(crowd).toHaveLength(3)
    for (let row = 0; row < crowd.length; row += 1) {
      expect(crowd[row]?.center).toEqual(centerOf(scene, row, CROWD_START_COLUMN))
    }
  })

  it('ajoute un jeton par unité posée, centré sur sa case', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 1, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }

    const actors = renderScene(scene, CAMERA, opened.intervention).actors
    const units = actors.filter((actor) => actor.kind === 'unit')

    expect(units).toHaveLength(1)
    expect(units[0]?.center).toEqual(centerOf(scene, 1, 2))
    expect(units[0]?.fill).toBeTruthy()
  })

  it('rend le rapport de vie de chaque unité', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'fumigene', 0, 3)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const maxHp = unitDefinition('fumigene').maxHp

    const units = renderScene(scene, CAMERA, opened.intervention).actors.filter(
      (actor) => actor.kind === 'unit',
    )
    expect(units[0]?.hpRatio).toBeCloseTo(1, 6)

    const hurt: InterventionState = {
      ...opened.intervention,
      units: opened.intervention.units.map((unit) =>
        Object.freeze({ ...unit, hp: Math.round(maxHp / 2) }),
      ),
    }
    const damaged = renderScene(scene, CAMERA, hurt).actors.filter(
      (actor) => actor.kind === 'unit',
    )
    expect(damaged[0]?.hpRatio).toBeCloseTo(0.5, 6)
  })

  it('signale une unité hors d’état en gris', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'fusil', 2, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const dead: InterventionState = {
      ...opened.intervention,
      units: opened.intervention.units.map((unit) => Object.freeze({ ...unit, hp: 0 })),
    }

    const units = renderScene(scene, CAMERA, dead).actors.filter(
      (actor) => actor.kind === 'unit',
    )
    expect(units[0]?.fill).toBe('#46525e')
    expect(units[0]?.hpRatio).toBe(0)
  })

  it('fait suivre la foule jusqu’à la colonne de défense', () => {
    const scene = sceneFor()
    let running = startIntervention(placement())
    // Sans unité, la foule avance d'une case tous les deux pas.
    running = tickIntervention(tickIntervention(running))

    const actors = renderScene(scene, CAMERA, running).actors
    const crowd = actors.filter((actor) => actor.kind === 'crowd')
    for (let row = 0; row < crowd.length; row += 1) {
      expect(crowd[row]?.center).toEqual(centerOf(scene, row, CROWD_START_COLUMN + 1))
    }

    // Une percée mène à la colonne de défense, jamais au-delà.
    let breached = startIntervention(placement())
    for (let step = 0; step < 4 * DEFENSE_COLUMN && breached.status === 'en-cours'; step += 1) {
      breached = tickIntervention(breached)
    }
    expect(breached.status).toBe('termine')
    const late = renderScene(scene, CAMERA, breached).actors.filter(
      (actor) => actor.kind === 'crowd',
    )
    for (const actor of late) {
      const row = late.indexOf(actor)
      expect(actor.center).toEqual(centerOf(scene, row, DEFENSE_COLUMN))
    }
  })

  it('teint la foule contenue', () => {
    const scene = sceneFor()
    const calm: InterventionState = {
      ...placement(),
      lanes: placement().lanes.map((lane, row) =>
        row === 0 ? Object.freeze({ ...lane, controlled: true, control: 0 }) : lane,
      ),
    }

    const crowd = renderScene(scene, CAMERA, calm).actors.filter(
      (actor) => actor.kind === 'crowd',
    )
    expect(crowd[0]?.fill).toBe('#3f5866')
    expect(crowd[1]?.fill).not.toBe('#3f5866')
  })

  it('produit les mêmes jetons à chaque rendu', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 0, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const first = renderScene(scene, CAMERA, opened.intervention).actors
    const second = renderScene(scene, CAMERA, opened.intervention).actors
    expect(second).toEqual(first)
  })
})

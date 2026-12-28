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

  it('pose trois manifestants par file, la tête à la colonne de départ', () => {
    const scene = sceneFor()
    const actors = renderScene(scene, CAMERA, placement()).actors
    const crowd = actors.filter((actor) => actor.kind === 'crowd')

    expect(crowd).toHaveLength(9)
    for (let row = 0; row < 3; row += 1) {
      const file = crowd.filter((actor) => actor.key.startsWith(`crowd-${row}-`))
      expect(file.map((actor) => actor.spriteId)).toEqual(['isole', 'casseur', 'echauffeur'])
      expect(file[0]?.center).toEqual(centerOf(scene, row, CROWD_START_COLUMN))
      // Les rangs arrière suivent la file, en retrait de la tête.
      expect(file[2]?.center.x ?? Infinity).toBeLessThan(file[1]?.center.x ?? -Infinity)
      expect(file[1]?.center.x ?? Infinity).toBeLessThan(file[0]?.center.x ?? -Infinity)
    }
  })

  it('affiche tout le dispositif policier avant placement : 2 flashball, 2 fumigène, 1 fusil', () => {
    const scene = sceneFor()
    const actors = renderScene(scene, CAMERA, placement()).actors
    const units = actors.filter((actor) => actor.kind === 'unit')

    expect(units).toHaveLength(5)
    expect(units.every((actor) => actor.reserve)).toBe(true)
    expect(units.map((actor) => actor.spriteId).sort()).toEqual([
      'flashball',
      'flashball',
      'fumigene',
      'fumigene',
      'fusil',
    ])
    expect(actors.filter((actor) => actor.kind === 'crowd')).toHaveLength(9)
  })

  it('pose une unité sur sa case et garde le reste du dispositif en réserve', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 1, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }

    const actors = renderScene(scene, CAMERA, opened.intervention).actors
    const units = actors.filter((actor) => actor.kind === 'unit')
    const placed = units.filter((actor) => !actor.reserve)
    const reserve = units.filter((actor) => actor.reserve)

    expect(units).toHaveLength(5)
    expect(placed).toHaveLength(1)
    expect(reserve).toHaveLength(4)
    expect(placed[0]?.center).toEqual(centerOf(scene, 1, 2))
    expect(placed[0]?.fill).toBeTruthy()
  })

  it('laisse les réserves à leur place quand une unité est posée', () => {
    const scene = sceneFor()
    const before = new Map(
      renderScene(scene, CAMERA, placement())
        .actors.filter((actor) => actor.reserve)
        .map((actor) => [actor.key, actor.center] as const),
    )
    const opened = placeUnit(createInitialState(), placement(), 'fumigene', 0, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }

    const reserve = renderScene(scene, CAMERA, opened.intervention).actors.filter(
      (actor) => actor.reserve,
    )
    expect(reserve).toHaveLength(4)
    for (const actor of reserve) {
      expect(actor.center).toEqual(before.get(actor.key))
    }
  })

  it('rend le rapport de vie de chaque unité posée seulement', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'fumigene', 0, 3)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const maxHp = unitDefinition('fumigene').maxHp

    const units = renderScene(scene, CAMERA, opened.intervention).actors.filter(
      (actor) => actor.kind === 'unit',
    )
    const placed = units.find((actor) => !actor.reserve)
    expect(placed?.hpRatio).toBeCloseTo(1, 6)
    const reserves = units.filter((actor) => actor.reserve)
    expect(reserves.every((actor) => actor.hpRatio === undefined)).toBe(true)

    const hurt: InterventionState = {
      ...opened.intervention,
      units: opened.intervention.units.map((unit) =>
        Object.freeze({ ...unit, hp: Math.round(maxHp / 2) }),
      ),
    }
    const damaged = renderScene(scene, CAMERA, hurt)
      .actors.filter((actor) => actor.kind === 'unit')
      .find((actor) => !actor.reserve)
    expect(damaged?.hpRatio).toBeCloseTo(0.5, 6)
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

    const units = renderScene(scene, CAMERA, dead)
      .actors.filter((actor) => actor.kind === 'unit')
      .filter((actor) => !actor.reserve)
    expect(units[0]?.fill).toBe('#46525e')
    expect(units[0]?.hpRatio).toBe(0)
  })

  it('fait suivre la foule jusqu’à la colonne de défense', () => {
    const scene = sceneFor()
    let running = startIntervention(placement())
    // Sans unité, la foule avance d'une case tous les deux pas.
    running = tickIntervention(tickIntervention(running))

    const heads = renderScene(scene, CAMERA, running).actors.filter(
      (actor) => actor.kind === 'crowd' && actor.spriteId === 'isole',
    )
    expect(heads).toHaveLength(3)
    for (let row = 0; row < heads.length; row += 1) {
      expect(heads[row]?.center).toEqual(centerOf(scene, row, CROWD_START_COLUMN + 1))
    }

    // Une percée mène à la colonne de défense, jamais au-delà.
    let breached = startIntervention(placement())
    for (let step = 0; step < 4 * DEFENSE_COLUMN && breached.status === 'en-cours'; step += 1) {
      breached = tickIntervention(breached)
    }
    expect(breached.status).toBe('termine')
    const late = renderScene(scene, CAMERA, breached)
      .actors.filter((actor) => actor.kind === 'crowd' && actor.spriteId === 'isole')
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
    const firstLane = crowd.filter((actor) => actor.key.startsWith('crowd-0-'))
    const secondLane = crowd.filter((actor) => actor.key.startsWith('crowd-1-'))
    expect(firstLane).toHaveLength(3)
    expect(firstLane.every((actor) => actor.fill === '#3f5866')).toBe(true)
    expect(secondLane.every((actor) => actor.fill !== '#3f5866')).toBe(true)
  })

  it('attribue les sprites 2D au dispositif complet et aux neuf manifestants', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 1, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }

    const actors = renderScene(scene, CAMERA, opened.intervention).actors
    const placed = actors.find((actor) => actor.kind === 'unit' && !actor.reserve)
    expect(placed?.spriteId).toBe('flashball')
    expect(placed?.flip).toBe(false)
    expect(placed?.down).toBe(false)
    expect(placed?.spriteSize).toBeGreaterThan(0)

    const units = actors.filter((actor) => actor.kind === 'unit')
    expect(units.map((actor) => actor.spriteId).sort()).toEqual([
      'flashball',
      'flashball',
      'fumigene',
      'fumigene',
      'fusil',
    ])

    const crowd = actors.filter((actor) => actor.kind === 'crowd')
    expect(crowd).toHaveLength(9)
    expect(crowd.map((actor) => actor.spriteId)).toEqual([
      'isole',
      'casseur',
      'echauffeur',
      'isole',
      'casseur',
      'echauffeur',
      'isole',
      'casseur',
      'echauffeur',
    ])
    expect(crowd.every((actor) => actor.flip)).toBe(true)
  })

  it('marque une unité hors d’état sans changer son sprite', () => {
    const scene = sceneFor()
    const opened = placeUnit(createInitialState(), placement(), 'fumigene', 0, 3)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const dead: InterventionState = {
      ...opened.intervention,
      units: opened.intervention.units.map((unit) =>
        Object.freeze({ ...unit, hp: 0 }),
      ),
    }

    const units = renderScene(scene, CAMERA, dead)
      .actors.filter((actor) => actor.kind === 'unit')
      .filter((actor) => !actor.reserve)
    expect(units[0]?.spriteId).toBe('fumigene')
    expect(units[0]?.down).toBe(true)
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

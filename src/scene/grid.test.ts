import { describe, expect, it } from 'vitest'
import type { Zone } from '../data/zones'
import { streetNameFor } from '../data/streetNames'
import {
  DEFENSE_COLUMN,
  INTERVENTION_COLUMNS,
  INTERVENTION_ROWS,
  PLACEMENT_MIN_COLUMN,
} from '../game/balance'
import { isPlacementCell } from '../game/intervention'
import { boundsOf, DEG, project, type Camera } from './projection'
import { renderScene } from './render'
import { buildStreetScene, type StreetScene } from './street'
import { buildInterventionGrid, projectGrid, zoneOfColumn } from './grid'

function makeZone(id: number, surfaceHa = 300): Zone {
  return {
    id,
    label: id === 1 ? '1er arrondissement' : `${id}e arrondissement`,
    name: 'Test',
    centroid: [48.85, 2.35],
    surfaceHa,
    tension: 0,
  }
}

function sceneFor(zoneId: number): StreetScene {
  return buildStreetScene(makeZone(zoneId, 100 + zoneId * 25), streetNameFor(zoneId))
}

/** Poses extrêmes de la caméra : descente quasi-plomb, vue 3/4, vue du dessus. */
const CAMERAS: Camera[] = [
  { yaw: 36 * DEG, elevation: 78 * DEG },
  { yaw: 40 * DEG, elevation: 38 * DEG },
  { yaw: 0, elevation: 90 * DEG },
]

function viewBoxBounds(scene: StreetScene, camera: Camera) {
  const [minX, minY, width, height] = renderScene(scene, camera).viewBox
    .split(' ')
    .map(Number)
  return { minX, minY, maxX: minX + width, maxY: minY + height }
}

describe('quadrillage d’intervention au sol de la rue', () => {
  it('produit le même quadrillage pour la même scène', () => {
    const scene = sceneFor(11)
    expect(buildInterventionGrid(scene)).toEqual(buildInterventionGrid(scene))
  })

  it('reproduit le quadrillage de jeu : 3 files, 5 colonnes', () => {
    const grid = buildInterventionGrid(sceneFor(4))
    expect(grid.rows).toBe(INTERVENTION_ROWS)
    expect(grid.columns).toBe(INTERVENTION_COLUMNS)
    expect(grid.cells).toHaveLength(INTERVENTION_ROWS * INTERVENTION_COLUMNS)
  })

  it('répartit les zones dans l’ordre de la règle', () => {
    const grid = buildInterventionGrid(sceneFor(4))
    const counts = grid.cells.reduce<Record<string, number>>((acc, cell) => {
      acc[cell.zone] = (acc[cell.zone] ?? 0) + 1
      return acc
    }, {})

    // Colonnes 0-1 approche, 2-3 placement, 4 défense, sur trois files.
    expect(counts.approche).toBe(PLACEMENT_MIN_COLUMN * INTERVENTION_ROWS)
    expect(counts.placement).toBe(
      (DEFENSE_COLUMN - PLACEMENT_MIN_COLUMN) * INTERVENTION_ROWS,
    )
    expect(counts.defense).toBe(INTERVENTION_ROWS)
  })

  it('marque comme plaçables exactement les cases de la zone de placement', () => {
    const grid = buildInterventionGrid(sceneFor(9))
    for (const cell of grid.cells) {
      expect(cell.placeable).toBe(isPlacementCell(cell.row, cell.col))
      if (cell.placeable) {
        expect(cell.zone).toBe('placement')
      }
    }
    expect(grid.cells.filter((cell) => cell.placeable)).toHaveLength(
      (DEFENSE_COLUMN - PLACEMENT_MIN_COLUMN) * INTERVENTION_ROWS,
    )
  })

  it('nomme les zones de colonnes dans l’ordre approche → défense', () => {
    expect(zoneOfColumn(0)).toBe('approche')
    expect(zoneOfColumn(PLACEMENT_MIN_COLUMN - 1)).toBe('approche')
    expect(zoneOfColumn(PLACEMENT_MIN_COLUMN)).toBe('placement')
    expect(zoneOfColumn(DEFENSE_COLUMN - 1)).toBe('placement')
    expect(zoneOfColumn(DEFENSE_COLUMN)).toBe('defense')
    expect(zoneOfColumn(INTERVENTION_COLUMNS - 1)).toBe('defense')
  })

  it('tient la chaussée sur toute la longueur de la rue', () => {
    for (const zoneId of [1, 5, 12, 20]) {
      const scene = sceneFor(zoneId)
      const grid = buildInterventionGrid(scene)
      const halfWidth = scene.streetWidth / 2

      for (const cell of grid.cells) {
        expect(cell.x0).toBeGreaterThanOrEqual(0)
        expect(cell.x1).toBeLessThanOrEqual(scene.length + 1e-6)
        expect(cell.y0).toBeGreaterThanOrEqual(-halfWidth - 1e-6)
        expect(cell.y1).toBeLessThanOrEqual(halfWidth + 1e-6)
        expect(cell.x1).toBeGreaterThan(cell.x0)
        expect(cell.y1).toBeGreaterThan(cell.y0)
      }
    }
  })

  it('ne fait pas chevaucher deux cases', () => {
    const grid = buildInterventionGrid(sceneFor(7))
    for (const a of grid.cells) {
      for (const b of grid.cells) {
        if (a === b) {
          continue
        }
        const overlapX = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)
        const overlapY = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
        expect(overlapX > 1e-6 && overlapY > 1e-6).toBe(false)
      }
    }
  })

  it.each(CAMERAS.map((camera, index) => ({ camera, index })))(
    'projette les 15 cases dans le cadre de la scène (caméra $index)',
    ({ camera }) => {
      const scene = sceneFor(15)
      const grid = buildInterventionGrid(scene)
      const projected = projectGrid(grid, camera)

      expect(projected).toHaveLength(INTERVENTION_ROWS * INTERVENTION_COLUMNS)

      const box = viewBoxBounds(scene, camera)
      for (const cell of projected) {
        expect(cell.path.startsWith('M')).toBe(true)
        expect(Number.isFinite(cell.center.x)).toBe(true)
        expect(Number.isFinite(cell.center.y)).toBe(true)
      }

      const bounds = boundsOf(projected.map((cell) => cell.center))
      expect(bounds.minX).toBeGreaterThanOrEqual(box.minX - 0.05)
      expect(bounds.maxX).toBeLessThanOrEqual(box.maxX + 0.05)
      expect(bounds.minY).toBeGreaterThanOrEqual(box.minY - 0.05)
      expect(bounds.maxY).toBeLessThanOrEqual(box.maxY + 0.05)
    },
  )

  it('oriente l’approche vers la gauche de l’écran et la défense vers la droite', () => {
    const camera: Camera = { yaw: 40 * DEG, elevation: 38 * DEG }
    const scene = sceneFor(2)
    const grid = buildInterventionGrid(scene)
    const projected = projectGrid(grid, camera)

    // Centre moyen d'une colonne sur ses trois files : la rue s'étage donc de
    // gauche (approche) à droite (défense), file par file.
    const byCol = new Map<number, number[]>()
    for (const cell of projected) {
      const current = byCol.get(cell.col)
      if (current === undefined) {
        byCol.set(cell.col, [cell.center.x])
      } else {
        current.push(cell.center.x)
      }
    }

    const means = Array.from(byCol.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([, xs]) => xs.reduce((sum, x) => sum + x, 0) / xs.length)

    for (let col = 1; col < means.length; col += 1) {
      expect(means[col] as number).toBeGreaterThan(means[col - 1] as number)
    }

    // Contrôle direct : une case d'approche est à gauche d'une case de défense.
    const approach = projected.find((cell) => cell.zone === 'approche')
    const defense = projected.find((cell) => cell.zone === 'defense')
    expect(approach && defense && approach.center.x < defense.center.x).toBe(true)
  })

  it('garde le centre projeté au milieu de la diagonale', () => {
    const camera: Camera = { yaw: 36 * DEG, elevation: 78 * DEG }
    const scene = sceneFor(6)
    const grid = buildInterventionGrid(scene)
    const cell = grid.cells[0]
    if (!cell) {
      throw new Error('quadrillage vide')
    }
    const projected = projectGrid(grid, camera)[0]
    if (!projected) {
      throw new Error('projection vide')
    }

    const cornerA = project({ x: cell.x0, y: cell.y0, z: 0 }, camera)
    const cornerC = project({ x: cell.x1, y: cell.y1, z: 0 }, camera)
    expect(projected.center.x).toBeCloseTo((cornerA.x + cornerC.x) / 2, 6)
    expect(projected.center.y).toBeCloseTo((cornerA.y + cornerC.y) / 2, 6)
  })
})
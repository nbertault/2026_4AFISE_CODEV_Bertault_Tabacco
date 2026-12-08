import { describe, expect, it } from 'vitest'
import type { Zone } from '../data/zones'
import { streetNameFor } from '../data/streetNames'
import {
  DEG,
  isVisible,
  nearness,
  project,
  viewBoxOf,
} from './projection'
import { buildStreetScene, type StreetScene } from './street'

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

const CAMERA = { yaw: 19 * DEG, elevation: 34 * DEG }

describe('projection axonométrique', () => {
  it('projette l’origine sur l’origine', () => {
    expect(project({ x: 0, y: 0, z: 0 }, CAMERA)).toEqual({ x: 0, y: 0 })
  })

  it('vue du dessus : la hauteur ne se voit plus', () => {
    const top = { yaw: 0, elevation: 90 * DEG }
    const ground = project({ x: 0, y: 10, z: 0 }, top)
    const roof = project({ x: 0, y: 10, z: 20 }, top)
    expect(roof.y).toBeCloseTo(ground.y, 6)
  })

  it('un point plus proche de la caméra est plus profond', () => {
    const near = nearness({ x: 0, y: 10, z: 0 }, CAMERA)
    const far = nearness({ x: 0, y: -10, z: 0 }, CAMERA)
    expect(near).toBeGreaterThan(far)
  })

  it('la face supérieure est toujours visible', () => {
    expect(isVisible({ x: 0, y: 0, z: 1 }, CAMERA)).toBe(true)
  })

  it('la face opposée à la caméra est masquée', () => {
    expect(isVisible({ x: 0, y: -1, z: 0 }, CAMERA)).toBe(false)
    expect(isVisible({ x: 0, y: 1, z: 0 }, CAMERA)).toBe(true)
  })

  it('construit une viewBox finie et non vide', () => {
    const box = viewBoxOf([
      { x: 0, y: 0 },
      { x: 100, y: 40 },
    ])
    const parts = box.split(' ').map(Number)
    expect(parts).toHaveLength(4)
    expect(parts.every((value) => Number.isFinite(value))).toBe(true)
    expect(parts[2]).toBeGreaterThan(100)
    expect(parts[3]).toBeGreaterThan(40)
  })
})

describe('génération procédurale des rues', () => {
  it('produit la même scène pour la même zone', () => {
    const first = buildStreetScene(makeZone(11), 'Rue Oberkampf')
    const second = buildStreetScene(makeZone(11), 'Rue Oberkampf')
    expect(second).toEqual(first)
  })

  it('produit des scènes différentes selon l’arrondissement', () => {
    const a = buildStreetScene(makeZone(3), streetNameFor(3))
    const b = buildStreetScene(makeZone(16), streetNameFor(16))
    expect(`${a.streetWidth}-${a.length}-${a.buildings.length}`).not.toBe(
      `${b.streetWidth}-${b.length}-${b.buildings.length}`,
    )
  })

  it.each(Array.from({ length: 20 }, (_, index) => index + 1))(
    'génère une rue cohérente pour la zone %i',
    (zoneId) => {
      const scene = buildStreetScene(makeZone(zoneId, 100 + zoneId * 25), streetNameFor(zoneId))

      expect(scene.buildings.length).toBeGreaterThan(6)
      expect(scene.streetName.length).toBeGreaterThan(3)
      expect(scene.streetWidth).toBeGreaterThanOrEqual(14)
      expect(scene.streetWidth).toBeLessThanOrEqual(24)

      const far = scene.buildings.filter((building) => building.row === 'far')
      const background = scene.buildings.filter((building) => building.row === 'background')
      expect(far.length).toBeGreaterThan(3)
      expect(background.length).toBeGreaterThan(1)

      for (const building of scene.buildings) {
        expect(building.height).toBeGreaterThanOrEqual(15)
        expect(building.height).toBeLessThanOrEqual(32)
        expect(building.width).toBeGreaterThan(0)
        expect(building.y).toBeGreaterThan(scene.groundMinY)
        expect(building.y + building.depth).toBeLessThan(scene.groundMaxY)
        expect(building.litWindows.length).toBeLessThan(building.floors * building.bays)
      }

      assertNoOverlap(far)
      assertNoOverlap(background)
    },
  )

  it('laisse un trou dans la façade à hauteur de la rue perpendiculaire', () => {
    const scenes = Array.from({ length: 20 }, (_, index) =>
      buildStreetScene(makeZone(index + 1), streetNameFor(index + 1)),
    ).filter((scene): scene is StreetScene => scene.crossStreet !== null)

    expect(scenes.length).toBeGreaterThan(5)

    for (const scene of scenes) {
      const cross = scene.crossStreet
      if (!cross) {
        continue
      }
      const blocked = scene.buildings.filter(
        (building) =>
          building.row === 'far' &&
          building.x < cross.x + cross.width / 2 &&
          building.x + building.width > cross.x - cross.width / 2,
      )
      expect(blocked).toHaveLength(0)
    }
  })
})

function assertNoOverlap(buildings: { x: number; width: number; key: string }[]) {
  const sorted = [...buildings].sort((a, b) => a.x - b.x)
  for (let index = 1; index < sorted.length; index += 1) {
    const previous = sorted[index - 1]
    const current = sorted[index]
    if (!previous || !current) {
      continue
    }
    expect(previous.x + previous.width).toBeLessThanOrEqual(current.x + 0.001)
  }
}

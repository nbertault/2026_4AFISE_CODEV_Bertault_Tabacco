import { describe, expect, it } from 'vitest'
import { computeZoneNeighbors, type BoundaryFeature } from './neighbors'
import { EXPECTED_ZONE_COUNT, loadMapData } from './zones'

function square(
  id: number,
  minLon: number,
  minLat: number,
  size = 0.01,
): BoundaryFeature {
  return {
    properties: { c_ar: id },
    geometry: {
      coordinates: [
        [
          [minLon, minLat],
          [minLon + size, minLat],
          [minLon + size, minLat + size],
          [minLon, minLat + size],
          [minLon, minLat],
        ],
      ],
    },
  }
}

describe('voisinage des arrondissements', () => {
  const { neighbors, collection } = loadMapData()

  it('donne un voisinage à chacun des 20 arrondissements', () => {
    expect(neighbors.size).toBe(EXPECTED_ZONE_COUNT)
    for (const feature of collection.features) {
      const id = feature.properties.c_ar
      expect(neighbors.get(id)?.length ?? 0).toBeGreaterThan(0)
    }
  })

  it('est une relation symétrique, sans soi-même ni doublon', () => {
    for (const [id, list] of neighbors) {
      expect(list).not.toContain(id)
      expect(new Set(list).size).toBe(list.length)
      expect([...list].sort((a, b) => a - b)).toEqual(list)
      for (const other of list) {
        expect(neighbors.get(other)).toContain(id)
      }
    }
  })

  it('retrouve les frontières connues de Paris', () => {
    expect(neighbors.get(1)).toEqual([2, 3, 4, 6, 7, 8, 9])
    expect(neighbors.get(13)).toEqual([5, 12, 14])
    expect(neighbors.get(20)).toEqual([11, 12, 19])
  })

  it('ne considère pas un contact en un coin comme un voisinage', () => {
    // Le 4e et le 6e se touchent seulement à la pointe de l'île Saint-Louis.
    expect(neighbors.get(4)).not.toContain(6)
    expect(neighbors.get(1)).not.toContain(5)
  })
})

describe('computeZoneNeighbors', () => {
  it('retient deux carrés qui partagent une arête', () => {
    const result = computeZoneNeighbors({
      features: [square(1, 0, 0), square(2, 0.01, 0)],
    })
    expect(result.get(1)).toEqual([2])
    expect(result.get(2)).toEqual([1])
  })

  it('rejette deux carrés qui ne se touchent qu’en un coin', () => {
    const result = computeZoneNeighbors({
      features: [square(1, 0, 0), square(2, 0.01, 0.01)],
    })
    expect(result.get(1)).toEqual([])
    expect(result.get(2)).toEqual([])
  })

  it('ne dépend pas de l’ordre des features ni du sens des anneaux', () => {
    const a = square(1, 0, 0)
    const b = square(2, 0.01, 0)
    const reversed: BoundaryFeature = {
      ...b,
      geometry: { coordinates: [b.geometry.coordinates[0].slice().reverse()] },
    }
    const forward = computeZoneNeighbors({ features: [a, b] })
    const backward = computeZoneNeighbors({ features: [reversed, a] })
    expect([...forward.entries()]).toEqual([...backward.entries()])
  })
})

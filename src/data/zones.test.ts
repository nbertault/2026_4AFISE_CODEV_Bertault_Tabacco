import { describe, expect, it } from 'vitest'
import {
  EXPECTED_ZONE_COUNT,
  loadMapData,
  ordinalArrondissement,
  zoneLabel,
} from './zones'

describe('ordinalArrondissement', () => {
  it('utilise « 1er » pour le premier arrondissement', () => {
    expect(ordinalArrondissement(1)).toBe('1er')
  })

  it('utilise le suffixe « e » pour les autres', () => {
    expect(ordinalArrondissement(2)).toBe('2e')
    expect(ordinalArrondissement(20)).toBe('20e')
  })

  it('compose un libellé complet', () => {
    expect(zoneLabel(10)).toBe('10e arrondissement')
  })
})

describe('données des arrondissements', () => {
  const { zones, collection } = loadMapData()

  it('contient exactement 20 arrondissements', () => {
    expect(collection.features).toHaveLength(EXPECTED_ZONE_COUNT)
    expect(zones).toHaveLength(EXPECTED_ZONE_COUNT)
  })

  it('numérote les zones de 1 à 20, dans l’ordre', () => {
    const expected = Array.from({ length: EXPECTED_ZONE_COUNT }, (_, i) => i + 1)
    expect(zones.map((zone) => zone.id)).toEqual(expected)
  })

  it('donne un nom et une surface à chaque zone', () => {
    for (const zone of zones) {
      expect(zone.name.length).toBeGreaterThan(0)
      expect(zone.surfaceHa).toBeGreaterThan(0)
    }
  })

  it('place chaque centroïde à l’intérieur de l’emprise des arrondissements', () => {
    const lats: number[] = []
    const lons: number[] = []
    for (const feature of collection.features) {
      for (const polygon of feature.geometry.coordinates) {
        for (const [lon, lat] of polygon) {
          lons.push(lon)
          lats.push(lat)
        }
      }
    }
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLon = Math.min(...lons)
    const maxLon = Math.max(...lons)

    for (const zone of zones) {
      const [lat, lon] = zone.centroid
      expect(lat).toBeGreaterThan(minLat)
      expect(lat).toBeLessThan(maxLat)
      expect(lon).toBeGreaterThan(minLon)
      expect(lon).toBeLessThan(maxLon)
    }
  })

  it('démarre toutes les zones au niveau de tension zéro', () => {
    for (const zone of zones) {
      expect(zone.tension).toBe(0)
    }
  })
})

describe('loadMapData', () => {
  it('rejette un fichier incomplet', () => {
    const broken = JSON.stringify({ type: 'FeatureCollection', features: [] })
    expect(() => loadMapData(broken)).toThrow(/20 arrondissements attendus/)
  })

  it('rejette une source qui n’est pas du JSON', () => {
    expect(() => loadMapData('pas du json')).toThrow()
  })
})

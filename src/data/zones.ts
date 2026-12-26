import rawGeoJson from './arrondissements.geojson?raw'
import { computeZoneNeighbors, type ZoneNeighbors } from './neighbors'

export type TensionLevel = 0 | 1 | 2 | 3

export type LatLngTuple = [number, number]

export interface Zone {
  id: number
  label: string
  name: string
  centroid: LatLngTuple
  surfaceHa: number
  tension: TensionLevel
}

interface ZoneFeatureProperties {
  c_ar: number
  l_ar: string
  l_aroff: string
  surface: number
  geom_x_y: { lon: number; lat: number }
}

interface ArrondissementFeature {
  type: 'Feature'
  geometry: { type: 'Polygon'; coordinates: number[][][] }
  properties: ZoneFeatureProperties
}

export interface ArrondissementCollection {
  type: 'FeatureCollection'
  features: ArrondissementFeature[]
}

export interface MapData {
  zones: Zone[]
  collection: ArrondissementCollection
  /** Arrondissements limitrophes, déduits des frontières du GeoJSON. */
  neighbors: ZoneNeighbors
}

export const EXPECTED_ZONE_COUNT = 20

export const TENSION_LEVELS: readonly { level: TensionLevel; label: string }[] = [
  { level: 0, label: 'Calme' },
  { level: 1, label: 'Vigilance' },
  { level: 2, label: 'Tension' },
  { level: 3, label: 'Critique' },
]

/** À partir de ce niveau, la rue devient visible : la zone est « chaude ». */
export const HOT_TENSION: TensionLevel = 2

export function tensionLabel(level: TensionLevel): string {
  return TENSION_LEVELS[level]?.label ?? 'Calme'
}

export function isHotTension(level: TensionLevel): boolean {
  return level >= HOT_TENSION
}

export function tensionNote(level: TensionLevel): string {
  switch (level) {
    case 0:
      return 'Aucune manifestation signalée. La zone reste calme.'
    case 1:
      return 'Rassemblement sporadique signalé. Le dispositif reste allégé.'
    case 2:
      return 'Manifestation en cours. La rue est visible depuis la carte.'
    case 3:
      return 'Zone critique. Le dispositif est saturé, la rue reste visible.'
  }
}

/** « 1er », « 2e », … « 20e ». */
export function ordinalArrondissement(id: number): string {
  return id === 1 ? '1er' : `${id}e`
}

export function zoneLabel(id: number): string {
  return `${ordinalArrondissement(id)} arrondissement`
}

/**
 * Charge le GeoJSON versionné et le transforme en zones typées.
 *
 * Le fichier est importé en `?raw` puis parsé à l'exécution : cela évite à
 * TypeScript d'inférer des milliers de littéraux de coordonnées, et rend le
 * validateur explicite.
 */
export function loadMapData(source: string = rawGeoJson): MapData {
  const parsed: unknown = JSON.parse(source)

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('GeoJSON invalide : objet attendu')
  }

  const collection = parsed as ArrondissementCollection
  if (!Array.isArray(collection.features)) {
    throw new Error('GeoJSON invalide : propriété "features" absente')
  }
  if (collection.features.length !== EXPECTED_ZONE_COUNT) {
    throw new Error(
      `${EXPECTED_ZONE_COUNT} arrondissements attendus, ${collection.features.length} reçus`,
    )
  }

  const zones = collection.features
    .map((feature): Zone => {
      const { c_ar, l_aroff, surface, geom_x_y } = feature.properties
      return {
        id: c_ar,
        label: zoneLabel(c_ar),
        name: l_aroff,
        centroid: [geom_x_y.lat, geom_x_y.lon],
        surfaceHa: Math.round(surface / 10_000),
        tension: 0,
      }
    })
    .sort((a, b) => a.id - b.id)

  zones.forEach((zone, index) => {
    if (zone.id !== index + 1) {
      throw new Error(`Numérotation inattendue des arrondissements : ${zone.id} en position ${index + 1}`)
    }
  })

  return { zones, collection, neighbors: computeZoneNeighbors(collection) }
}

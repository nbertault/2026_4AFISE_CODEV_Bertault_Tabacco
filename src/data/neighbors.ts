/** Précision d'arrondi des coordonnées : 6 décimales, soit ~11 cm à Paris. */
const COORD_PRECISION = 1e6

/** Forme minimale d'un arrondissement pour déduire son contour. */
export interface BoundaryFeature {
  properties: { c_ar: number }
  geometry: { coordinates: number[][][] }
}

/** Arrondissements voisins, indexés par numéro d'arrondissement. */
export type ZoneNeighbors = ReadonlyMap<number, readonly number[]>

function roundCoordinate(value: number): string {
  return String(Math.round(value * COORD_PRECISION))
}

function edgeKey(
  from: readonly number[],
  to: readonly number[],
): string {
  const a = `${roundCoordinate(from[0])},${roundCoordinate(from[1])}`
  const b = `${roundCoordinate(to[0])},${roundCoordinate(to[1])}`
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

function collectEdges(feature: BoundaryFeature): Set<string> {
  const edges = new Set<string>()
  for (const ring of feature.geometry.coordinates) {
    for (let index = 0; index < ring.length - 1; index += 1) {
      edges.add(edgeKey(ring[index], ring[index + 1]))
    }
  }
  return edges
}

function shareEdge(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a]
  for (const edge of small) {
    if (large.has(edge)) {
      return true
    }
  }
  return false
}

/**
 * Déduit les arrondissements limitrophes des frontières du GeoJSON.
 *
 * Deux arrondissements sont voisins quand ils partagent au moins une arête de
 * frontière — un segment entier, pas un sommet isolé. Deux arrondissements qui
 * se touchent seulement en un coin (le 4e et le 6e, par exemple) ne sont donc
 * pas voisins. Le seuil est robuste au bruit de coordonnées grâce à l'arrondi
 * à six décimales, et la relation est toujours symétrique.
 *
 * Le résultat est trié par numéro d'arrondissement puis par voisin : la carte
 * rend le même voisinage à chaque chargement, sans dépendre de l'ordre du
 * fichier.
 */
export function computeZoneNeighbors(collection: {
  features: readonly BoundaryFeature[]
}): ZoneNeighbors {
  const entries = collection.features
    .map((feature) => ({
      id: feature.properties.c_ar,
      edges: collectEdges(feature),
    }))
    .sort((a, b) => a.id - b.id)

  const neighbors = new Map<number, number[]>()
  for (const entry of entries) {
    neighbors.set(entry.id, [])
  }

  for (let i = 0; i < entries.length; i += 1) {
    for (let j = i + 1; j < entries.length; j += 1) {
      if (shareEdge(entries[i].edges, entries[j].edges)) {
        neighbors.get(entries[i].id)!.push(entries[j].id)
        neighbors.get(entries[j].id)!.push(entries[i].id)
      }
    }
  }

  const frozen = new Map<number, readonly number[]>()
  for (const [id, list] of neighbors) {
    frozen.set(id, Object.freeze([...list].sort((a, b) => a - b)))
  }
  return frozen
}

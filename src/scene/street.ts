import type { TensionLevel, Zone } from '../data/zones'
import { chance, clamp, intRange, mulberry32, range, round1, type Rng } from './prng'

/**
 * Génération procédurale d'une rue.
 *
 * Aucune donnée géographique réelle n'est utilisée : la scène est un décor
 * stylisé, calibré sur des ordres de grandeur parisiens (rue de 14 à 24 m,
 * immeubles de 15 à 22 m, parcelles de 9 à 21 m). Le nom de la rue, lui, est
 * réel — c'est le seul ancrage au lieu.
 */

export type BuildingRow = 'far' | 'background'

export interface Building {
  key: string
  row: BuildingRow
  /** Coin minimal en plan, en mètres. */
  x: number
  y: number
  width: number
  depth: number
  height: number
  floors: number
  bays: number
  /** Variation de teinte, 0 ≤ tone ≤ 1. */
  tone: number
  /** Indices à plat des fenêtres éclairées. */
  litWindows: number[]
  chimneys: number
}

export interface CrossStreet {
  x: number
  width: number
}

export interface StreetScene {
  zoneId: number
  zoneLabel: string
  zoneName: string
  streetName: string
  tension: TensionLevel
  streetWidth: number
  sidewalk: number
  length: number
  crossStreet: CrossStreet | null
  buildings: Building[]
  /** Plan de façade de la rangée principale (y négatif). */
  facadeY: number
  /** Bord extérieur du trottoir côté caméra. */
  nearEdgeY: number
  groundMinY: number
  groundMaxY: number
}

export const FAR_ROW_DEPTH = 15
export const BACKGROUND_OFFSET = 19

const MAX_ATTEMPTS = 400

export function buildStreetScene(zone: Zone, streetName: string): StreetScene {
  const rng = mulberry32(zone.id * 0x9e3779b1 + 0x85ebca6b)

  const streetWidth = round1(range(rng, 14, 24))
  const sidewalk = round1(range(rng, 3.4, 4.8))
  const halfWidth = streetWidth / 2

  const length = round1(82 + clamp(zone.surfaceHa, 90, 900) * 0.06 + range(rng, 0, 18))
  const facadeY = -(halfWidth + sidewalk)
  const nearEdgeY = halfWidth + sidewalk

  const crossStreet = buildCrossStreet(rng, length, zone.id)
  const blocked = crossStreet
    ? { from: crossStreet.x - crossStreet.width / 2 - 1, to: crossStreet.x + crossStreet.width / 2 + 1 }
    : null

  const buildings: Building[] = []
  buildings.push(...buildRow(rng, {
    row: 'far',
    from: -8,
    to: length + 8,
    baseY: facadeY,
    blocked,
    depth: [12, 17],
    height: [15, 22],
    lot: [8, 15],
    gap: [0.25, 0.7],
    zone,
  }))

  const backgroundFacade = facadeY - BACKGROUND_OFFSET
  buildings.push(...buildRow(rng, {
    row: 'background',
    from: -14,
    to: length + 14,
    baseY: backgroundFacade,
    blocked,
    depth: [12, 18],
    height: [24, 32],
    lot: [11, 22],
    gap: [1.2, 3.2],
    zone,
  }))

  return {
    zoneId: zone.id,
    zoneLabel: zone.label,
    zoneName: zone.name,
    streetName,
    tension: zone.tension,
    streetWidth,
    sidewalk,
    length,
    crossStreet,
    buildings,
    facadeY,
    nearEdgeY,
    groundMinY: backgroundFacade - 18 - 8,
    groundMaxY: nearEdgeY + 22,
  }
}

interface RowOptions {
  row: BuildingRow
  from: number
  to: number
  baseY: number
  blocked: { from: number; to: number } | null
  depth: [number, number]
  height: [number, number]
  lot: [number, number]
  gap: [number, number]
  zone: Zone
}

function buildRow(rng: Rng, options: RowOptions): Building[] {
  const buildings: Building[] = []
  let cursor = options.from
  let index = 0
  let attempts = 0

  while (cursor < options.to && attempts < MAX_ATTEMPTS) {
    attempts += 1
    const width = round1(range(rng, options.lot[0], options.lot[1]))
    const start = cursor
    const end = start + width

    if (options.blocked && end > options.blocked.from && start < options.blocked.to) {
      cursor = round1(options.blocked.to + range(rng, 0.5, 1.5))
      continue
    }

    const depth = round1(range(rng, options.depth[0], options.depth[1]))
    const height = round1(range(rng, options.height[0], options.height[1]))
    const floors = Math.max(2, Math.round(height / 3.2))
    const bays = Math.max(2, Math.round(width / 3.4))

    buildings.push({
      key: `${options.row}-${index}`,
      row: options.row,
      x: round1(start),
      y: round1(options.baseY - depth),
      width,
      depth,
      height,
      floors,
      bays,
      tone: rng(),
      litWindows: pickLitWindows(rng, floors, bays, options.row, options.zone.tension),
      chimneys: options.row === 'far' ? intRange(rng, 0, 2) : 0,
    })

    index += 1
    cursor = round1(end + range(rng, options.gap[0], options.gap[1]))
  }

  return buildings
}

function pickLitWindows(
  rng: Rng,
  floors: number,
  bays: number,
  row: BuildingRow,
  tension: TensionLevel,
): number[] {
  const density = row === 'background' ? 0.05 : 0.06 + tension * 0.05
  const total = floors * bays
  const target = Math.round(total * density)
  const lit: number[] = []

  for (let attempt = 0; attempt < target * 4 && lit.length < target; attempt += 1) {
    const index = intRange(rng, 0, total - 1)
    if (!lit.includes(index)) {
      lit.push(index)
    }
  }

  return lit.sort((a, b) => a - b)
}

function buildCrossStreet(rng: Rng, length: number, zoneId: number): CrossStreet | null {
  // Une rue perpendiculaire sur cinq environ : elle ouvre la composition et
  // donne une profondeur que la seule rangée de façade ne procure pas.
  if (!chance(rng, 0.78) || zoneId % 7 === 0) {
    return null
  }
  return {
    x: round1(range(rng, length * 0.34, length * 0.68)),
    width: round1(range(rng, 11, 16)),
  }
}

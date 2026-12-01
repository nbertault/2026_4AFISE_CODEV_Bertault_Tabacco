import {
  facadeMatrix,
  isVisible,
  nearness,
  pathFrom,
  project,
  viewBoxOf,
  type Camera,
  type Vec2,
  type Vec3,
} from './projection'
import type { Building, BuildingRow, StreetScene } from './street'

/**
 * Rendu procédural de la scène en polygones SVG.
 *
 * Tout est calculé ici, sans React : les tests peuvent vérifier la géométrie et
 * l'ordre de dessin sans monter de composant.
 */

export interface Face {
  key: string
  d: string
  fill: string
  opacity?: number
  transform?: string
  stroke?: string
  strokeWidth?: number
}

export interface BuildingRender {
  key: string
  faces: Face[]
}

export interface SceneRender {
  viewBox: string
  ground: Face[]
  buildings: BuildingRender[]
}

interface Palette {
  top: string
  facade: string
  end: string
  back: string
  window: string
  lit: string
  shopfront: string
}

const PALETTE: Record<BuildingRow, Palette> = {
  far: {
    top: '#33454f',
    facade: '#202d38',
    end: '#182430',
    back: '#131c24',
    window: '#0a1319',
    lit: '#f0b429',
    shopfront: '#0c151c',
  },
  background: {
    top: '#1a252f',
    facade: '#141d26',
    end: '#101820',
    back: '#0c141a',
    window: '#080f15',
    lit: '#8a6a1f',
    shopfront: '#0a1117',
  },
}

const GROUND = {
  base: '#0b131a',
  grid: '#22343f',
  road: '#151f28',
  pavement: '#1d2832',
  pavementEdge: '#3a5164',
  marking: '#456878',
  crosswalk: '#31485a',
}

const ACCENT: Record<number, string> = {
  2: '#c98a2b',
  3: '#b34747',
}

export function renderScene(scene: StreetScene, camera: Camera): SceneRender {
  const ground = renderGround(scene, camera)
  const accent = ACCENT[scene.tension] ?? '#2e4a5c'
  ground.push(...renderTensionMarks(scene, camera, accent))
  ground.push(...renderContactShadows(scene, camera))

  const sorted = [...scene.buildings].sort(
    (a, b) =>
      nearness({ x: a.x + a.width / 2, y: a.y + a.depth / 2, z: 0 }, camera) -
      nearness({ x: b.x + b.width / 2, y: b.y + b.depth / 2, z: 0 }, camera),
  )

  const buildings = sorted.map((building) => ({
    key: building.key,
    faces: renderBuilding(building, camera, PALETTE[building.row]),
  }))

  return {
    viewBox: viewBoxOf(collectPoints(scene, camera)),
    ground,
    buildings,
  }
}

/* ------------------------------------------------------------------ sol */

function renderGround(scene: StreetScene, camera: Camera): Face[] {
  const halfWidth = scene.streetWidth / 2
  const far = scene.facadeY
  const near = scene.nearEdgeY

  const faces: Face[] = [
    {
      key: 'ground',
      d: flatRect(-400, scene.length + 400, scene.groundMinY - 300, scene.groundMaxY + 300, camera),
      fill: GROUND.base,
    },
  ]

  faces.push(...renderGrid(scene, camera))

  faces.push(
    {
      key: 'road',
      d: flatRect(-20, scene.length + 20, -halfWidth, halfWidth, camera),
      fill: GROUND.road,
    },
    {
      key: 'pavement-far',
      d: flatRect(-20, scene.length + 20, far, -halfWidth, camera),
      fill: GROUND.pavement,
    },
    {
      key: 'pavement-near',
      d: flatRect(-20, scene.length + 20, halfWidth, near, camera),
      fill: GROUND.pavement,
    },
    {
      key: 'pavement-edge',
      d: flatRect(-20, scene.length + 20, halfWidth - 0.25, halfWidth, camera),
      fill: GROUND.pavementEdge,
      opacity: 0.55,
    },
  )

  if (scene.crossStreet) {
    const { x, width } = scene.crossStreet
    faces.push({
      key: 'cross-road',
      d: flatRect(x - width / 2, x + width / 2, scene.groundMinY, -halfWidth, camera),
      fill: GROUND.road,
    })
  }

  faces.push(...renderMarkings(scene, camera))
  return faces
}

/** Trame au sol tous les 12 m : elle donne l'échelle et pose le décor. */
function renderGrid(scene: StreetScene, camera: Camera): Face[] {
  const faces: Face[] = []
  const step = 12
  const from = -132
  const to = scene.length + 132
  const minY = scene.groundMinY - 96
  const maxY = scene.groundMaxY + 96

  for (let x = Math.ceil(from / step) * step; x < to; x += step) {
    faces.push({
      key: `grid-x-${x}`,
      d: flatRect(x, x + 0.14, minY, maxY, camera),
      fill: GROUND.grid,
      opacity: 0.35,
    })
  }

  for (let y = Math.ceil(minY / step) * step; y < maxY; y += step) {
    faces.push({
      key: `grid-y-${y}`,
      d: flatRect(from, to, y, y + 0.14, camera),
      fill: GROUND.grid,
      opacity: 0.35,
    })
  }

  return faces
}

function renderMarkings(scene: StreetScene, camera: Camera): Face[] {
  const faces: Face[] = []
  const halfWidth = scene.streetWidth / 2

  for (let x = 2; x < scene.length - 2; x += 12) {
    faces.push({
      key: `centre-${x}`,
      d: flatRect(x, x + 5, -0.14, 0.14, camera),
      fill: GROUND.marking,
      opacity: 0.5,
    })
  }

  const cross = scene.crossStreet
  if (cross) {
    const start = cross.x - cross.width / 2 - 4.5
    for (let index = 0; index < 9; index += 1) {
      const x = start + index * 0.95
      faces.push({
        key: `crosswalk-${index}`,
        d: flatRect(x, x + 0.45, -halfWidth + 0.6, halfWidth - 0.6, camera),
        fill: GROUND.crosswalk,
      })
    }
  }

  return faces
}

/** Liseré coloré : la tension de la zone se lit aussi dans la rue. */
function renderTensionMarks(scene: StreetScene, camera: Camera, accent: string): Face[] {
  if (scene.tension < 2) {
    return []
  }
  const halfWidth = scene.streetWidth / 2
  return [
    {
      key: 'tension-kerb',
      d: flatRect(-20, scene.length + 20, -halfWidth - 0.35, -halfWidth, camera),
      fill: accent,
      opacity: 0.65,
    },
    {
      key: 'tension-near',
      d: flatRect(-20, scene.length + 20, halfWidth, halfWidth + 0.35, camera),
      fill: accent,
      opacity: 0.35,
    },
  ]
}

/** Ombre portée au sol : c'est ce qui pose les volumes, plus que l'angle. */
function renderContactShadows(scene: StreetScene, camera: Camera): Face[] {
  const faces: Face[] = []
  for (const building of scene.buildings) {
    if (building.row !== 'far') {
      continue
    }
    faces.push({
      key: `shadow-${building.key}`,
      d: flatRect(
        building.x + 2.4,
        building.x + building.width + 3.1,
        building.y + building.depth + 1.6,
        building.y + building.depth + 4.4,
        camera,
      ),
      fill: '#000000',
      opacity: 0.32,
    })
  }
  return faces
}

/* -------------------------------------------------------------- bâtiments */

function renderBuilding(building: Building, camera: Camera, palette: Palette): Face[] {
  const tintTop = tint(palette.top, 0.9 + building.tone * 0.22)
  const tintFacade = tint(palette.facade, 0.92 + building.tone * 0.16)
  const tintEnd = tint(palette.end, 0.9 + building.tone * 0.16)

  const faces = boxFaces(
    building.x,
    building.y,
    building.x + building.width,
    building.y + building.depth,
    building.height,
    camera,
    { top: tintTop, front: tintFacade, end: tintEnd, back: palette.back },
  )

  for (let index = 0; index < building.chimneys; index += 1) {
    const fraction = 0.22 + index * 0.42
    const cx = building.x + building.width * fraction
    const cy = building.y + building.depth * 0.5
    faces.push(
      ...boxFaces(cx, cy, cx + 1.5, cy + 1.4, building.height + 2.1, camera, {
        top: tintEnd,
        front: palette.end,
        end: palette.back,
        back: palette.back,
      }),
    )
  }

  if (building.row === 'far') {
    faces.push(...renderFacadeDetails(building, camera, palette))
  }

  return faces
}

interface BoxColours {
  top: string
  front: string
  end: string
  back: string
}

function boxFaces(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  height: number,
  camera: Camera,
  colours: BoxColours,
): Face[] {
  const key = `${x0}-${y0}-${height}`
  const faces: Face[] = []

  const add = (name: string, normal: Vec3, corners: Vec3[], fill: string) => {
    if (!isVisible(normal, camera)) {
      return
    }
    faces.push({
      key: `${key}-${name}`,
      d: pathFrom(corners.map((corner) => project(corner, camera))),
      fill,
    })
  }

  add('back', { x: 0, y: -1, z: 0 }, [
    { x: x0, y: y0, z: 0 },
    { x: x1, y: y0, z: 0 },
    { x: x1, y: y0, z: height },
    { x: x0, y: y0, z: height },
  ], colours.back)

  add('west', { x: -1, y: 0, z: 0 }, [
    { x: x0, y: y0, z: 0 },
    { x: x0, y: y1, z: 0 },
    { x: x0, y: y1, z: height },
    { x: x0, y: y0, z: height },
  ], colours.end)

  add('east', { x: 1, y: 0, z: 0 }, [
    { x: x1, y: y1, z: 0 },
    { x: x1, y: y0, z: 0 },
    { x: x1, y: y0, z: height },
    { x: x1, y: y1, z: height },
  ], colours.end)

  add('top', { x: 0, y: 0, z: 1 }, [
    { x: x0, y: y0, z: height },
    { x: x1, y: y0, z: height },
    { x: x1, y: y1, z: height },
    { x: x0, y: y1, z: height },
  ], colours.top)

  add('front', { x: 0, y: 1, z: 0 }, [
    { x: x0, y: y1, z: 0 },
    { x: x1, y: y1, z: 0 },
    { x: x1, y: y1, z: height },
    { x: x0, y: y1, z: height },
  ], colours.front)

  return faces
}

function renderFacadeDetails(building: Building, camera: Camera, palette: Palette): Face[] {
  const facadeY = building.y + building.depth
  const transform = facadeMatrix({ x: building.x, y: facadeY, z: 0 }, camera)
  const width = building.width
  const height = building.height

  const windowRects: string[] = []
  const litRects: string[] = []

  const groundFloor = 4.4
  const cornice = 0.9
  const upper = Math.max(0.8, height - groundFloor - cornice)
  const floorHeight = upper / Math.max(1, building.floors - 1)
  const slot = (width - 2.2) / building.bays
  const windowWidth = Math.min(1.5, slot * 0.52)
  const windowHeight = Math.min(1.7, floorHeight * 0.58)

  for (let floor = 1; floor < building.floors; floor += 1) {
    for (let bay = 0; bay < building.bays; bay += 1) {
      const index = floor * building.bays + bay
      if ((bay * 7 + floor * 13 + Math.round(building.tone * 100)) % 11 === 0) {
        continue
      }
      const u = 1.1 + bay * slot + (slot - windowWidth) / 2
      const v = groundFloor + (floor - 1) * floorHeight + (floorHeight - windowHeight) / 2
      const rect = localRect(u, v, windowWidth, windowHeight)
      if (building.litWindows.includes(index)) {
        litRects.push(rect)
      } else {
        windowRects.push(rect)
      }
    }
  }

  const faces: Face[] = [
    {
      key: `${building.key}-shopfront`,
      d: localRect(0.6, 0.25, width - 1.2, 3.5),
      fill: palette.shopfront,
      transform,
    },
    {
      key: `${building.key}-cornice`,
      d: localRect(0, height - cornice, width, cornice * 0.55),
      fill: palette.end,
      transform,
      opacity: 0.85,
    },
  ]

  if (windowRects.length > 0) {
    faces.push({
      key: `${building.key}-windows`,
      d: windowRects.join(''),
      fill: palette.window,
      transform,
    })
  }

  if (litRects.length > 0) {
    faces.push({
      key: `${building.key}-lit`,
      d: litRects.join(''),
      fill: palette.lit,
      transform,
      opacity: 0.9,
    })
  }

  return faces
}

/* ---------------------------------------------------------------- helpers */

function flatRect(x0: number, x1: number, y0: number, y1: number, camera: Camera): string {
  return pathFrom([
    project({ x: x0, y: y0, z: 0 }, camera),
    project({ x: x1, y: y0, z: 0 }, camera),
    project({ x: x1, y: y1, z: 0 }, camera),
    project({ x: x0, y: y1, z: 0 }, camera),
  ])
}

/** Rectangle en coordonnées locales de façade : u vers la droite, v vers le haut. */
function localRect(u: number, v: number, width: number, height: number): string {
  return `M${round2(u)} ${round2(v)}h${round2(width)}v${round2(height)}h${round2(-width)}Z`
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function collectPoints(scene: StreetScene, camera: Camera): Vec2[] {
  const points: Vec2[] = []
  let minX = Infinity
  let maxX = -Infinity

  for (const building of scene.buildings) {
    const top = building.height + 2.2
    for (const x of [building.x, building.x + building.width]) {
      for (const y of [building.y, building.y + building.depth]) {
        points.push(project({ x, y, z: 0 }, camera))
        points.push(project({ x, y, z: top }, camera))
      }
    }
    minX = Math.min(minX, building.x)
    maxX = Math.max(maxX, building.x + building.width)
  }

  if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
    return [
      project({ x: 0, y: scene.groundMinY, z: 0 }, camera),
      project({ x: scene.length, y: scene.groundMinY, z: 0 }, camera),
      project({ x: scene.length, y: scene.groundMaxY, z: 0 }, camera),
      project({ x: 0, y: scene.groundMaxY, z: 0 }, camera),
    ]
  }

  // Bord du trottoir au premier plan : le cadre ne doit pas couper net les façades.
  const foreground = scene.nearEdgeY + 1
  points.push(project({ x: minX, y: foreground, z: 0 }, camera))
  points.push(project({ x: maxX, y: foreground, z: 0 }, camera))

  return points
}

function tint(hex: string, factor: number): string {
  const value = Number.parseInt(hex.slice(1), 16)
  const red = Math.min(255, Math.round(((value >> 16) & 0xff) * factor))
  const green = Math.min(255, Math.round(((value >> 8) & 0xff) * factor))
  const blue = Math.min(255, Math.round((value & 0xff) * factor))
  return `rgb(${red} ${green} ${blue})`
}

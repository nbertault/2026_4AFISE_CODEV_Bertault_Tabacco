/**
 * Projection axonométrique.
 *
 * Pas de perspective, pas de WebGL : une caméra orthographique inclinée suffit
 * à donner une vue 3/4 volumique. C'est volontaire — un diorama se lit mieux
 * qu'une vraie 3D pour un plateau de jeu.
 */

export interface Vec3 {
  x: number
  y: number
  z: number
}

export interface Vec2 {
  x: number
  y: number
}

/** Angles en radians. */
export interface Camera {
  yaw: number
  elevation: number
}

export const DEG = Math.PI / 180

/**
 * Repère monde : x court le long de la rue, y la traverse (la caméra est du côté
 * des y positifs), z monte.
 *
 * L'axe écran va vers le bas, comme en SVG : un point plus proche de la caméra
 * (y plus grand) descend à l'écran.
 */
export function project(point: Vec3, camera: Camera): Vec2 {
  const yawSin = Math.sin(camera.yaw)
  const yawCos = Math.cos(camera.yaw)
  const elevationSin = Math.sin(camera.elevation)
  const elevationCos = Math.cos(camera.elevation)

  const rotatedX = point.x * yawCos - point.y * yawSin
  const rotatedY = point.x * yawSin + point.y * yawCos

  return {
    x: rotatedX,
    y: rotatedY * elevationSin - point.z * elevationCos,
  }
}

/** Croît en s'approchant de la caméra : c'est la clé de tri du peintre. */
export function nearness(point: Vec3, camera: Camera): number {
  const rotatedY = point.x * Math.sin(camera.yaw) + point.y * Math.cos(camera.yaw)
  return rotatedY * Math.cos(camera.elevation) + point.z * Math.sin(camera.elevation)
}

/** Une face est visible si sa normale pointe vers la caméra. */
export function isVisible(normal: Vec3, camera: Camera): boolean {
  const turned =
    normal.x * Math.sin(camera.yaw) + normal.y * Math.cos(camera.yaw)
  const facing =
    turned * Math.cos(camera.elevation) + normal.z * Math.sin(camera.elevation)
  return facing > 1e-6
}

export function pathFrom(points: Vec2[], close = true): string {
  const first = points[0]
  if (!first) {
    return ''
  }
  const head = `M${round(first.x)} ${round(first.y)}`
  const rest = points
    .slice(1)
    .map((point) => `L${round(point.x)} ${round(point.y)}`)
    .join('')
  return `${head}${rest}${close ? 'Z' : ''}`
}

export interface Bounds {
  minX: number
  minY: number
  maxX: number
  maxY: number
}

export function boundsOf(points: Vec2[]): Bounds {
  return points.reduce<Bounds>(
    (acc, point) => ({
      minX: Math.min(acc.minX, point.x),
      minY: Math.min(acc.minY, point.y),
      maxX: Math.max(acc.maxX, point.x),
      maxY: Math.max(acc.maxY, point.y),
    }),
    { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity },
  )
}

/** viewBox SVG avec marge proportionnelle, prêt pour `preserveAspectRatio`. */
export function viewBoxOf(points: Vec2[], padding = 0.06): string {
  const bounds = boundsOf(points)
  const width = Math.max(1, bounds.maxX - bounds.minX)
  const height = Math.max(1, bounds.maxY - bounds.minY)
  const padX = width * padding
  const padY = height * padding
  return [
    round(bounds.minX - padX),
    round(bounds.minY - padY),
    round(width + padX * 2),
    round(height + padY * 2),
  ].join(' ')
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * Matrice SVG pour dessiner une façade à plat en coordonnées locales
 * (u le long de la rue, v vers le haut), plutôt que de projeter chaque fenêtre.
 *
 * La projection étant orthographique, elle est affine sur un plan : une simple
 * matrice suffit et garde un unique nœud par façade.
 */
export function facadeMatrix(origin: Vec3, camera: Camera): string {
  const yawSin = Math.sin(camera.yaw)
  const yawCos = Math.cos(camera.yaw)
  const elevationSin = Math.sin(camera.elevation)
  const elevationCos = Math.cos(camera.elevation)

  const projected = project(origin, camera)
  const a = yawCos
  const b = yawSin * elevationSin
  const c = 0
  const d = -elevationCos

  return `matrix(${round4(a)} ${round4(b)} ${c} ${round4(d)} ${round4(projected.x)} ${round4(projected.y)})`
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

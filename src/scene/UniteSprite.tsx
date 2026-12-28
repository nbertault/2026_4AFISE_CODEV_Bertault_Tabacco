import { useMemo } from 'react'
import { spriteBody, type SpriteId } from './sprites'

export interface UniteSpriteProps {
  /** Identifiant du personnage : unité de police ou type de manifestant. */
  id: SpriteId
  /** Abscisse de l'ancre des pieds dans le repère du diorama. */
  x: number
  /** Ordonnée de l'ancre des pieds dans le repère du diorama. */
  y: number
  /** Hauteur écran du canvas 256 × 256, en unités du viewBox. */
  size: number
  /** Retourne le personnage (la foule avance vers la droite). */
  flip?: boolean
  /** Unité hors d'état : silhouette estompée. */
  down?: boolean
}

/**
 * Personnage 2D du diorama, pieds ancrés en `(x, y)`.
 *
 * Le SVG est dessiné dans son repère 256 × 256 puis mis à l'échelle : le
 * point `(128, 256)` du canvas tombe exactement sur l'ancre au sol. Le groupe
 * est décoratif (`aria-hidden`) — la case ou la section porte déjà le texte
 * accessible.
 */
export function UniteSprite({
  id,
  x,
  y,
  size,
  flip = false,
  down = false,
}: UniteSpriteProps) {
  const body = useMemo(() => spriteBody(id), [id])
  const scale = size / 256
  const translateX = x + (flip ? 128 : -128) * scale
  const translateY = y - size
  const transform = `translate(${round4(translateX)} ${round4(translateY)}) scale(${round4(
    flip ? -scale : scale,
  )} ${round4(scale)})`

  return (
    <g
      className="street-scene__sprite"
      data-sprite={id}
      data-down={down ? 'true' : 'false'}
      aria-hidden="true"
      opacity={down ? 0.45 : 1}
      transform={transform}
    >
      <g dangerouslySetInnerHTML={{ __html: body }} />
    </g>
  )
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

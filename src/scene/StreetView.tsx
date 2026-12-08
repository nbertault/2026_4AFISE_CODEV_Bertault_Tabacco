import { useEffect, useMemo, useRef, useState } from 'react'
import { streetNameFor } from '../data/streetNames'
import { tensionLabel, type Zone } from '../data/zones'
import { DEG } from './projection'
import { buildStreetScene } from './street'
import { StreetScene } from './StreetScene'

interface StreetViewProps {
  zone: Zone
  onClose: () => void
}

/** Descente : quasi vue du dessus, puis bascule en 3/4. */
const START = { yaw: 36 * DEG, elevation: 78 * DEG }
const END = { yaw: 40 * DEG, elevation: 38 * DEG }
const DESCENT_MS = 750
const MAX_ROTATION = 0.26

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value))

const lerp = (from: number, to: number, t: number) => from + (to - from) * t

const easeOutCubic = (t: number) => 1 - (1 - t) ** 3

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function StreetView({ zone, onClose }: StreetViewProps) {
  const [reduced] = useState(prefersReducedMotion)
  const [progress, setProgress] = useState(reduced ? 1 : 0)
  const [rotation, setRotation] = useState(0)
  const dragRef = useRef<{ startX: number; startRotation: number } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  const scene = useMemo(
    () => buildStreetScene(zone, streetNameFor(zone.id)),
    [zone],
  )

  useEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()
    return () => {
      previousFocus.current?.focus()
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  useEffect(() => {
    if (reduced) {
      return
    }
    let frame = 0
    const start = performance.now()

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / DESCENT_MS)
      setProgress(elapsed)
      if (elapsed < 1) {
        frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced])

  const eased = easeOutCubic(progress)
  const yaw = lerp(START.yaw, END.yaw, eased) + rotation
  const elevation = lerp(START.elevation, END.elevation, eased)

  return (
    <section
      className="street-view"
      aria-label={`Vue de rue, ${scene.streetName}, ${zone.label}`}
    >
      <header className="street-view__bar">
        <div className="street-view__heading">
          <p className="street-view__eyebrow">
            Vue de rue — {zone.label}
            <span className="street-view__tension" data-level={zone.tension}>
              {tensionLabel(zone.tension)}
            </span>
          </p>
          <h2 className="street-view__title">{scene.streetName}</h2>
        </div>
        <button
          ref={closeRef}
          type="button"
          className="street-view__back"
          onClick={onClose}
        >
          Remonter <span aria-hidden="true">(Échap)</span>
        </button>
      </header>

      <div
        className="street-view__stage"
        onPointerDown={(event) => {
          dragRef.current = { startX: event.clientX, startRotation: rotation }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const drag = dragRef.current
          if (!drag) {
            return
          }
          const delta = (event.clientX - drag.startX) * 0.004
          setRotation(clamp(drag.startRotation + delta, -MAX_ROTATION, MAX_ROTATION))
        }}
        onPointerUp={() => {
          dragRef.current = null
        }}
        onPointerCancel={() => {
          dragRef.current = null
        }}
      >
        <StreetScene
          scene={scene}
          yaw={yaw}
          elevation={elevation}
          label={`${scene.streetName}, ${zone.label}, vue en perspective axonométrique`}
        />
      </div>

      <footer className="street-view__foot">
        <span>
          Décor stylisé généré pour la zone {zone.id.toString().padStart(2, '0')} —{' '}
          {scene.buildings.length} bâtiments
        </span>
        <span className="street-view__hint">Glissez horizontalement pour tourner la vue</span>
      </footer>
    </section>
  )
}

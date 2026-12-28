import { useEffect, useMemo, useRef, useState } from 'react'
import { BudgetShareChoice } from '../components/BudgetShareChoice'
import { streetNameFor } from '../data/streetNames'
import { tensionLabel, type Zone } from '../data/zones'
import { INTERVENTION_TICK_MS } from '../game/balance'
import {
  formatBudgetAmount,
  formatSharePercent,
  type Budget,
  type BudgetSharePercent,
} from '../game/budget'
import type { InterventionRecord } from '../game/effects'
import {
  crowdResolve,
  formatSuccessRate,
  outcomeNote,
  outcomeTitle,
  phaseLabel,
  remainingAvailable,
  type InterventionState,
} from '../game/intervention'
import type { GameState } from '../game/state'
import {
  UNIT_DEFINITIONS,
  unitDefinition,
  unitRefusal,
  unitRefusalLabel,
  type UnitId,
} from '../game/units'
import { buildInterventionGrid } from './grid'
import { DEG } from './projection'
import { buildStreetScene } from './street'
import { StreetScene } from './StreetScene'

interface StreetViewProps {
  zone: Zone
  /** Retour à la carte : abandonne l'intervention entamée, sinon referme. */
  onClose: () => void
  /** Budget restant, pour engager une part depuis la rue. */
  budget: Budget
  /** Intervention ouverte sur cette rue ; `null` tant qu'aucune ne l'est. */
  intervention: InterventionState | null
  /** État de jeu, pour la disponibilité des unités de la palette. */
  state: GameState
  /** Enregistrement de l'issue, renseigné une fois l'intervention terminée. */
  record: InterventionRecord | null
  /** Refus ou notice, à relire dans le panneau latéral. */
  notice: string | null
  onIntervene: (percent: BudgetSharePercent) => void
  onPlace: (unitId: UnitId, row: number, col: number) => void
  onStart: () => void
  onTick: () => void
  onAbandon: () => void
}

interface UnitAvailability {
  remaining: number
  refusal: ReturnType<typeof unitRefusal>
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

/**
 * Vue de rue, seul foyer des interventions.
 *
 * On descend dans la rue sans rien engager : le choix de la part du budget se
 * fait ici, puis le quadrillage se pose sur la chaussée elle-même. Le temps
 * interne de l'intervention avance seul tant que la phase `en-cours` dure,
 * pendant que l'horloge de la carte reste gelée côté App.
 *
 * « Remonter » (ou Échap) en intervention non terminée vaut abandon : la part
 * engagée est perdue et la confiance baisse — la règle est posée côté App, la
 * vue ne fait qu'appeler `onClose`.
 */
export function StreetView({
  zone,
  onClose,
  budget,
  intervention,
  state,
  record,
  notice,
  onIntervene,
  onPlace,
  onStart,
  onTick,
  onAbandon,
}: StreetViewProps) {
  const [reduced] = useState(prefersReducedMotion)
  const [progress, setProgress] = useState(reduced ? 1 : 0)
  const [rotation, setRotation] = useState(0)
  const [selectedUnit, setSelectedUnit] = useState<UnitId | null>(null)
  const dragRef = useRef<{ startX: number; startRotation: number } | null>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)
  const tickRef = useRef(onTick)

  const scene = useMemo(() => buildStreetScene(zone, streetNameFor(zone.id)), [zone])
  const grid = useMemo(() => buildInterventionGrid(scene), [scene])

  // Le callback de pas est relu à chaque rendu : l'intervalle, lui, ne se
  // recrée qu'au changement de phase, pour ne pas rater de pas.
  useEffect(() => {
    tickRef.current = onTick
  })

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
    if (intervention?.status !== 'en-cours') {
      return
    }
    const id = window.setInterval(() => tickRef.current(), INTERVENTION_TICK_MS)
    return () => window.clearInterval(id)
  }, [intervention?.status])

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

  const availabilityOf = (unitId: UnitId): UnitAvailability => {
    const unit = unitDefinition(unitId)
    const remaining =
      intervention === null ? 0 : remainingAvailable(state.roster, intervention, unitId)
    return {
      remaining,
      refusal: unitRefusal(unit, {
        credits: intervention?.credits ?? 0,
        stats: state.stats,
        available: remaining,
      }),
    }
  }

  const placing = intervention !== null && intervention.status === 'placement'
  const running = intervention !== null && intervention.status === 'en-cours'
  const resolved = intervention !== null && intervention.status === 'termine'
  const selected = placing && selectedUnit !== null ? availabilityOf(selectedUnit) : null
  const canPlace = placing && selected !== null && selected.refusal === null
  const initialControl =
    intervention !== null ? crowdResolve(intervention.tension) : 0

  return (
    <section
      className="street-view"
      aria-label={`Vue de rue, ${scene.streetName}, ${zone.label}${
        intervention !== null ? `, ${phaseLabel(intervention.status)}` : ''
      }`}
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
          {intervention !== null ? (
            <p className="street-view__phase">{phaseLabel(intervention.status)}</p>
          ) : null}
        </div>
        <div className="street-view__actions">
          {intervention !== null && !resolved ? (
            <button type="button" className="street-view__abandon" onClick={onAbandon}>
              Abandonner
            </button>
          ) : null}
          <button
            ref={closeRef}
            type="button"
            className="street-view__back"
            onClick={onClose}
          >
            {resolved ? 'Retour à la carte' : 'Remonter'}{' '}
            <span aria-hidden="true">(Échap)</span>
          </button>
        </div>
      </header>

      <div className="street-view__body">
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
            intervention={intervention}
            overlay={
              intervention !== null
                ? {
                    grid,
                    intervention,
                    selectedUnit,
                    canPlace,
                    onPlace: (row, col) => {
                      if (selectedUnit !== null) {
                        onPlace(selectedUnit, row, col)
                      }
                    },
                  }
                : null
            }
          />
        </div>

        <aside className="street-view__side" aria-live="polite">
          {notice ? (
            <p className="intervention-notice" role="status">
              {notice}
            </p>
          ) : null}

          {intervention === null ? (
            <>
              <p className="street-view__invite">
                La manifestation occupe cette voie. Engagez une part du budget pour
                poser vos unités sur le quadrillage de la rue.
              </p>
              <BudgetShareChoice budget={budget} onSelect={onIntervene} />
            </>
          ) : null}

          {placing && intervention !== null ? (
            <>
              <p className="intervention-side__credits">
                Crédits de la part engagée :{' '}
                <strong>{formatBudgetAmount(intervention.credits)}</strong>
              </p>
              <ul className="intervention-palette">
                {UNIT_DEFINITIONS.map((unit) => {
                  const availability = availabilityOf(unit.id)
                  const isSelected = selectedUnit === unit.id
                  return (
                    <li key={unit.id}>
                      <button
                        type="button"
                        className="intervention-unit-option"
                        data-selected={isSelected ? 'true' : 'false'}
                        aria-pressed={isSelected}
                        disabled={availability.refusal !== null}
                        onClick={() => setSelectedUnit(unit.id)}
                      >
                        <span className="intervention-unit-option__label">{unit.label}</span>
                        <span className="intervention-unit-option__role">{unit.role}</span>
                        <span className="intervention-unit-option__cost">
                          {formatBudgetAmount(unit.budgetCost)} · {unit.effectifCost}{' '}
                          effectifs · {availability.remaining} dispo.
                        </span>
                        {availability.refusal !== null ? (
                          <span className="intervention-unit-option__refusal">
                            {unitRefusalLabel(availability.refusal)}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
              <p className="intervention-legend">
                <span data-zone="approche">Approche de la foule</span>
                <span data-zone="placement">Zone de placement</span>
                <span data-zone="defense">Zone à défendre</span>
              </p>
              <p className="intervention-side__hint">
                {selectedUnit === null
                  ? 'Choisissez une unité, puis une case de la zone de placement, sur la rue.'
                  : 'Placez-la sur le quadrillage de la rue, puis lancez l’intervention.'}
              </p>
              <div className="intervention-side__actions">
                <button type="button" className="intervention-start" onClick={onStart}>
                  Lancer l’intervention
                </button>
              </div>
            </>
          ) : null}

          {running && intervention !== null ? (
            <>
              <p className="intervention-side__running">
                La foule progresse vers la zone à défendre. Le temps de jeu de la carte
                est gelé pendant l’intervention.
              </p>
              <ul className="street-view__lanes">
                {intervention.lanes.map((lane, row) => {
                  const progress =
                    initialControl > 0
                      ? Math.round((1 - lane.control / initialControl) * 100)
                      : lane.controlled
                        ? 100
                        : 0
                  return (
                    <li key={row} data-controlled={lane.controlled ? 'true' : 'false'}>
                      <span>File {row + 1}</span>
                      <span>
                        {lane.controlled ? 'Contenue' : `${progress}\u00a0%`}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </>
          ) : null}

          {resolved && intervention !== null && intervention.outcome !== null ? (
            <div className="intervention-result" data-outcome={intervention.outcome}>
              <h3 className="intervention-result__title">
                {outcomeTitle(intervention.outcome)}
              </h3>
              <p className="intervention-result__note">{outcomeNote(intervention.outcome)}</p>
              {intervention.outcome === 'controle' ? (
                <p className="intervention-result__success">
                  Taux de réussite :{' '}
                  <strong>{formatSuccessRate(intervention.success)}</strong>
                </p>
              ) : null}
              {record !== null ? (
                <p className="intervention-result__trust">
                  Confiance :{' '}
                  <strong>
                    {record.confianceDelta >= 0
                      ? `+${record.confianceDelta}`
                      : `${record.confianceDelta}`}
                  </strong>
                </p>
              ) : null}
            </div>
          ) : null}
        </aside>
      </div>

      <footer className="street-view__foot">
        <span>
          Décor stylisé généré pour la zone{' '}
          {zone.id.toString().padStart(2, '0')} — {scene.buildings.length} bâtiments
          {intervention !== null
            ? ` · Part engagée : ${formatBudgetAmount(intervention.share.amount)} (${formatSharePercent(intervention.share.percent)})`
            : ''}
        </span>
        <span className="street-view__hint">
          {intervention !== null
            ? 'Le temps de jeu carte est gelé pendant l’intervention'
            : 'Glissez horizontalement pour tourner la vue'}
        </span>
      </footer>
    </section>
  )
}
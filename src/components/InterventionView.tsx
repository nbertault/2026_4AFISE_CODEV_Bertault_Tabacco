import { Fragment, useEffect, useRef, useState } from 'react'
import {
  DEFENSE_COLUMN,
  INTERVENTION_COLUMNS,
  INTERVENTION_ROWS,
  INTERVENTION_TICK_MS,
  PLACEMENT_MIN_COLUMN,
} from '../game/balance'
import { formatBudgetAmount, formatSharePercent } from '../game/budget'
import type { InterventionRecord } from '../game/effects'
import {
  crowdResolve,
  formatSuccessRate,
  isPlacementCell,
  outcomeNote,
  outcomeTitle,
  phaseLabel,
  remainingAvailable,
  type InterventionState,
} from '../game/intervention'
import type { GameState } from '../game/state'
import { tensionLabel, type Zone } from '../data/zones'
import {
  UNIT_DEFINITIONS,
  unitDefinition,
  unitRefusal,
  unitRefusalLabel,
  type UnitId,
} from '../game/units'

interface InterventionViewProps {
  zone: Zone
  intervention: InterventionState
  state: GameState
  /** Enregistrement de l'issue, renseigné une fois l'intervention terminée. */
  record: InterventionRecord | null
  /** Refus de dernier placement, à relire sous la grille. */
  notice: string | null
  onPlace: (unitId: UnitId, row: number, col: number) => void
  onStart: () => void
  onAbandon: () => void
  onTick: () => void
  onClose: () => void
}

const ZONE_OF_COLUMN = (col: number): 'approche' | 'placement' | 'defense' =>
  col < PLACEMENT_MIN_COLUMN ? 'approche' : col >= DEFENSE_COLUMN ? 'defense' : 'placement'

/**
 * Vue dédiée à l'intervention sur une manifestation.
 *
 * Elle prend la place du plateau : la carte reste visible derrière, mais le
 * temps de jeu est gelé (l'horloge carte est verrouillée côté App). Le temps
 * interne à l'intervention avance seul, un pas toutes les `INTERVENTION_TICK_MS`,
 * tant que la phase `en-cours` dure.
 *
 * Le quadrillage se lit de gauche à droite : la foule approche, le joueur place
 * ses unités, la zone à défendre tient la droite. Tout est accessible au clavier :
 * les cases de placement sont des boutons, la palette aussi.
 */
export function InterventionView({
  zone,
  intervention,
  state,
  record,
  notice,
  onPlace,
  onStart,
  onAbandon,
  onTick,
  onClose,
}: InterventionViewProps) {
  const [selectedUnit, setSelectedUnit] = useState<UnitId | null>(null)
  const viewRef = useRef<HTMLElement>(null)
  const tickRef = useRef(onTick)

  // Le callback de pas est relu à chaque rendu : l'intervalle, lui, ne se
  // recrée qu'au changement de phase, pour ne pas rater de pas.
  useEffect(() => {
    tickRef.current = onTick
  })

  useEffect(() => {
    // On capture l'élément déclencheur AVANT de déplacer le focus : à l'envers,
    // on capturerait la propre section de la vue et le retour porterait sur
    // <body> au démontage.
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    viewRef.current?.focus()
    return () => {
      previousFocus?.focus()
    }
  }, [])

  useEffect(() => {
    if (intervention.status !== 'en-cours') {
      return
    }
    const id = window.setInterval(() => tickRef.current(), INTERVENTION_TICK_MS)
    return () => window.clearInterval(id)
  }, [intervention.status])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && intervention.status === 'termine') {
        event.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [intervention.status, onClose])

  const resolve = intervention.status === 'termine'
  const running = intervention.status === 'en-cours'
  const initialControl = crowdResolve(intervention.tension)

  const availabilityOf = (unitId: UnitId) => {
    const unit = unitDefinition(unitId)
    const remaining = remainingAvailable(state.roster, intervention, unitId)
    return {
      remaining,
      refusal: unitRefusal(unit, {
        credits: intervention.credits,
        stats: state.stats,
        available: remaining,
      }),
    }
  }

  const selected = selectedUnit === null ? null : availabilityOf(selectedUnit)
  const canPlace = selected !== null && selected.refusal === null

  return (
    <section
      ref={viewRef}
      className="intervention-view"
      tabIndex={-1}
      aria-label={`Intervention sur ${zone.label}, ${phaseLabel(intervention.status)}`}
    >
      <header className="intervention-view__bar">
        <div className="intervention-view__heading">
          <p className="intervention-view__eyebrow">
            Intervention — {zone.label}
            <span className="intervention-view__tension" data-level={intervention.tension}>
              {tensionLabel(intervention.tension)}
            </span>
          </p>
          <h2 className="intervention-view__title">{zone.name}</h2>
          <p className="intervention-view__phase">{phaseLabel(intervention.status)}</p>
        </div>
        {resolve ? (
          <button type="button" className="intervention-view__back" onClick={onClose}>
            Retour à la carte <span aria-hidden="true">(Échap)</span>
          </button>
        ) : (
          <button type="button" className="intervention-view__abandon" onClick={onAbandon}>
            Abandonner
          </button>
        )}
      </header>

      <div className="intervention-view__body">
        <div className="intervention-view__grid-zone">
          <div
            className="intervention-grid"
            role="group"
            aria-label={`Quadrillage : ${INTERVENTION_ROWS} files, ${INTERVENTION_COLUMNS} colonnes. La foule approche par la gauche, la zone à défendre est à droite.`}
            style={{ gridTemplateColumns: `auto repeat(${INTERVENTION_COLUMNS}, 1fr)` }}
          >
            {Array.from({ length: INTERVENTION_ROWS }, (_, row) => {
              const lane = intervention.lanes[row]
              const progress =
                initialControl > 0
                  ? Math.round((1 - lane.control / initialControl) * 100)
                  : lane.controlled
                    ? 100
                    : 0
              return (
                <Fragment key={row}>
                  <div className="intervention-grid__rowlabel">
                    <span className="intervention-grid__rowname">File {row + 1}</span>
                    <span
                      className="intervention-grid__progress"
                      data-controlled={lane.controlled ? 'true' : 'false'}
                    >
                      {lane.controlled ? 'Contenue' : `${progress}\u00a0%`}
                    </span>
                  </div>
                  {Array.from({ length: INTERVENTION_COLUMNS }, (_, col) => {
                    const unit = intervention.units.find(
                      (candidate) => candidate.row === row && candidate.col === col,
                    )
                    const isCrowd = lane.column === col
                    const placeable =
                      intervention.status === 'placement' && isPlacementCell(row, col)
                    const zoneOf = ZONE_OF_COLUMN(col)
                    const cellDescription = unit
                      ? `${unitDefinition(unit.unitId).label}, ${unit.hp} points de vie`
                      : isCrowd
                        ? 'foule'
                        : 'case libre'

                    const content = (
                      <>
                        {isCrowd ? (
                          <span className="intervention-crowd" aria-hidden="true" />
                        ) : null}
                        {unit ? (
                          <span
                            className="intervention-unit"
                            data-dead={unit.hp <= 0 ? 'true' : 'false'}
                          >
                            <span
                              className="intervention-unit__hp"
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(100, (unit.hp / unitDefinition(unit.unitId).maxHp) * 100),
                                )}%`,
                              }}
                            />
                          </span>
                        ) : null}
                      </>
                    )

                    if (placeable) {
                      return (
                        <button
                          key={col}
                          type="button"
                          className="intervention-cell"
                          data-zone={zoneOf}
                          data-crowd={isCrowd ? 'true' : 'false'}
                          // `aria-disabled` plutôt que `disabled` : la case reste
                          // dans l'ordre de tabulation et son aide est annoncée,
                          // au lieu d'être silencieusement sautée.
                          aria-disabled={!canPlace}
                          aria-label={`File ${row + 1}, colonne ${col + 1}, ${cellDescription}. ${
                            canPlace && selectedUnit !== null
                              ? `Poser ${unitDefinition(selectedUnit).label}.`
                              : 'Choisissez une unité d’abord.'
                          }`}
                          onClick={() => {
                            if (selectedUnit !== null) {
                              onPlace(selectedUnit, row, col)
                            }
                          }}
                        >
                          {content}
                        </button>
                      )
                    }
                    return (
                      <div
                        key={col}
                        className="intervention-cell"
                        data-zone={zoneOf}
                        data-crowd={isCrowd ? 'true' : 'false'}
                        role="img"
                        aria-label={`File ${row + 1}, colonne ${col + 1}, ${cellDescription}`}
                      >
                        {content}
                      </div>
                    )
                  })}
                </Fragment>
              )
            })}
          </div>
          <p className="intervention-legend">
            <span data-zone="approche">Approche de la foule</span>
            <span data-zone="placement">Zone de placement</span>
            <span data-zone="defense">Zone à défendre</span>
          </p>
          {notice ? (
            <p className="intervention-notice" role="status">
              {notice}
            </p>
          ) : null}
        </div>

        <aside className="intervention-side" aria-live="polite">
          {intervention.status === 'placement' ? (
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
                          {formatBudgetAmount(unit.budgetCost)} · {unit.effectifCost} effectifs ·{' '}
                          {availability.remaining} dispo.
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
              <p className="intervention-side__hint">
                {selectedUnit === null
                  ? 'Choisissez une unité, puis une case de la zone de placement.'
                  : 'Placez-la sur le quadrillage, puis lancez l’intervention.'}
              </p>
              <div className="intervention-side__actions">
                <button type="button" className="intervention-start" onClick={onStart}>
                  Lancer l’intervention
                </button>
              </div>
            </>
          ) : null}

          {running ? (
            <p className="intervention-side__running">
              La foule progresse vers la zone à défendre. Le temps de jeu de la carte
              est gelé pendant l’intervention.
            </p>
          ) : null}

          {resolve && intervention.outcome !== null ? (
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

      <footer className="intervention-view__foot">
        <span>
          Part engagée : {formatBudgetAmount(intervention.share.amount)} (
          {formatSharePercent(intervention.share.percent)})
        </span>
        <span className="intervention-view__hint">
          Le temps de jeu carte est gelé pendant l’intervention
        </span>
      </footer>
    </section>
  )
}
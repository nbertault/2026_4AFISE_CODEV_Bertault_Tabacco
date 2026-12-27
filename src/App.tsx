import { useEffect, useMemo, useRef, useState } from 'react'
import { BudgetMeter } from './components/BudgetMeter'
import { GameClock } from './components/GameClock'
import { GameOverDialog } from './components/GameOverDialog'
import { StatsBar } from './components/StatsBar'
import { Legend } from './components/Legend'
import { ParisMap } from './components/ParisMap'
import { ScoreMeter } from './components/ScoreMeter'
import { SettingsPanel } from './components/SettingsPanel'
import { ZoneList } from './components/ZoneList'
import { ZonePanel } from './components/ZonePanel'
import { isHotTension, loadMapData, type TensionLevel, type Zone } from './data/zones'
import { DEFAULT_SEED } from './game/balance'
import type { BudgetSharePercent } from './game/budget'
import { elapsedTicks } from './game/clock'
import { resolveIntervention, tensionShifts, type InterventionRecord } from './game/effects'
import {
  abandonIntervention,
  openIntervention,
  openRefusalLabel,
  placeRefusalLabel,
  placeUnit,
  startIntervention,
  tickIntervention,
  type InterventionState,
} from './game/intervention'
import { createInitialState, recoverState, type GameState } from './game/state'
import type { UnitId } from './game/units'
import { useGameClock } from './game/useGameClock'
import { useGameScore } from './game/useGameScore'
import { useGameTension } from './game/useGameTension'
import { useSettings } from './game/useSettings'
import { StreetView } from './scene/StreetView'

/** Intervention en cours : son état, si la zone était annoncée, son bilan. */
interface ActiveIntervention {
  readonly intervention: InterventionState
  readonly announced: boolean
  readonly record: InterventionRecord | null
}

export default function App() {
  const data = useMemo(() => loadMapData(), [])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [streetZoneId, setStreetZoneId] = useState<number | null>(null)
  // Chaque rejouer incrémente la graine : même règle, autre tirage. La graine
  // n'est pas persistée, un rechargement de page repart de `DEFAULT_SEED`.
  const [round, setRound] = useState(0)
  const seed = DEFAULT_SEED + round
  const [game, setGame] = useState<GameState>(createInitialState)
  const [activeIntervention, setActiveIntervention] = useState<ActiveIntervention | null>(null)
  const [interventionNotice, setInterventionNotice] = useState<string | null>(null)
  const settings = useSettings()
  const gameClock = useGameClock(
    settings.preferences.clockSpeed,
    settings.preferences.startPaused,
  )
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  // L'horloge carte est gelée pendant l'intervention : on retient si elle tournait
  // avant, pour la relancer à la fermeture. `resolvedRef` garde la résolution
  // contre elle-même, quel que soit l'ordre des callbacks.
  const wasRunningRef = useRef(false)
  const resolvedRef = useRef(false)
  const zoneIds = useMemo(() => data.zones.map((zone) => zone.id), [data])
  // Les interventions terminées rejouent leurs effets : la tension et le score
  // les reçoivent toutes deux, pour décrire le même parcours.
  const shifts = useMemo(() => tensionShifts(game.interventions), [game.interventions])
  const gameTension = useGameTension(gameClock.clock, game.stats, zoneIds, seed, shifts)
  const score = useGameScore(
    gameClock.clock,
    game.stats,
    zoneIds,
    seed,
    shifts,
    game.interventions,
  )
  const outcome = score.outcome
  const over = outcome !== 'en-cours'
  const stopClock = gameClock.stop
  const closeSettings = settings.closePanel
  const clockRunning = gameClock.running
  const elapsed = elapsedTicks(gameClock.clock)

  // La partie est finie : l'horloge s'arrête, la tension et la note se figent, et
  // le tiroir des paramètres se referme — deux dialogues modaux ouverts en même
  // temps se disputeraient le focus. `clockRunning` est une dépendance : si le
  // joueur relance malgré tout l'horloge, l'effet la rarrête.
  useEffect(() => {
    if (!over) {
      return
    }
    if (clockRunning) {
      stopClock()
    }
    closeSettings()
  }, [over, clockRunning, stopClock, closeSettings])

  // Le dispositif se soigne avec le temps de jeu, jamais avec les pas internes de
  // l'intervention (l'horloge carte est gelée pendant ce temps). Le soin est un
  // dérivé pur de l'état stocké et du pas écoulé : aucune accumulation, aucun
  // effet de bord. Il n'est « commité » dans l'état que lorsqu'une action du
  // joueur y touche déjà (placement, résolution).
  const effectiveGame = useMemo(() => recoverState(game, elapsed), [game, elapsed])

  const replay = () => {
    setRound((value) => value + 1)
    setSelectedId(null)
    setStreetZoneId(null)
    setGame(createInitialState())
    setActiveIntervention(null)
    setInterventionNotice(null)
    resolvedRef.current = false
    wasRunningRef.current = false
    gameClock.reset()
  }

  // La tension ne vient plus des données : elle est dérivée du temps écoulé et
  // de la confiance. On l'injecte ici pour que le reste de l'interface ne
  // manipule que des zones prêtes à afficher.
  const zones = useMemo(
    () =>
      data.zones.map((zone) => ({
        ...zone,
        tension: gameTension.tension[zone.id] ?? 0,
      })),
    [data, gameTension.tension],
  )

  const tensionByZone = useMemo(
    () =>
      Object.fromEntries(zones.map((zone) => [zone.id, zone.tension])) as Record<
        number,
        TensionLevel
      >,
    [zones],
  )

  const selected = zones.find((zone) => zone.id === selectedId) ?? null

  // L'ouverture exige une zone chaude, mais une fois la rue ouverte elle y reste
  // même si la tension redescend : sinon la dérive du temps éjecterait le joueur
  // au milieu de sa lecture.
  const streetZone = useMemo(() => {
    if (streetZoneId === null) {
      return null
    }
    const zone: Zone | undefined = zones.find((candidate) => candidate.id === streetZoneId)
    return zone ?? null
  }, [zones, streetZoneId])

  const openStreet = (id: number) => {
    const zone = zones.find((candidate) => candidate.id === id)
    if (zone && isHotTension(zone.tension)) {
      setSelectedId(id)
      setStreetZoneId(id)
    }
  }

  /**
   * Ouvre l'intervention depuis la vue de rue : débit de la part, gel de
   * l'horloge carte. Un refus (zone retombée, solde insuffisant) se relit dans
   * le panneau latéral de la rue, sans rien débiter.
   */
  const openFromStreet = (zoneId: number, percent: BudgetSharePercent) => {
    const zone = zones.find((candidate) => candidate.id === zoneId)
    if (zone === undefined) {
      return
    }
    const opened = openIntervention(effectiveGame, zoneId, zone.tension, percent)
    if (!opened.ok) {
      setInterventionNotice(openRefusalLabel(opened.reason))
      return
    }
    wasRunningRef.current = gameClock.running
    resolvedRef.current = false
    setSelectedId(zoneId)
    setGame(opened.state)
    setInterventionNotice(null)
    setActiveIntervention({
      intervention: opened.intervention,
      announced: gameTension.warnings.has(zoneId),
      record: null,
    })
    stopClock()
  }

  /** Pose une unité ; le refus de dernier se relit sous la grille. */
  const place = (unitId: UnitId, row: number, col: number) => {
    if (activeIntervention === null) {
      return
    }
    const result = placeUnit(effectiveGame, activeIntervention.intervention, unitId, row, col)
    if (!result.ok) {
      setInterventionNotice(placeRefusalLabel(result.reason))
      return
    }
    setInterventionNotice(null)
    setGame(result.state)
    setActiveIntervention({ ...activeIntervention, intervention: result.intervention })
  }

  /** Lancé : la phase de placement cède la place au déroulement. */
  const start = () => {
    if (activeIntervention === null) {
      return
    }
    setInterventionNotice(null)
    setActiveIntervention({
      ...activeIntervention,
      intervention: startIntervention(activeIntervention.intervention),
    })
  }

  /** Applique les effets d'une issue : confiance, tension, dispositif, journal. */
  const finishIntervention = (next: InterventionState) => {
    if (activeIntervention === null || resolvedRef.current) {
      return
    }
    const resolved = resolveIntervention(
      effectiveGame,
      next,
      elapsedTicks(gameClock.clock),
      activeIntervention.announced,
      data.neighbors.get(next.zoneId) ?? [],
    )
    resolvedRef.current = true
    if (resolved !== null) {
      setGame(resolved.state)
      setActiveIntervention({
        ...activeIntervention,
        intervention: next,
        record: resolved.record,
      })
    } else {
      setActiveIntervention({ ...activeIntervention, intervention: next })
    }
  }

  /** Un pas du temps interne, déclenché par la vue tant qu'elle déroule. */
  const tick = () => {
    if (activeIntervention === null) {
      return
    }
    if (activeIntervention.intervention.status !== 'en-cours') {
      return
    }
    const next = tickIntervention(activeIntervention.intervention)
    if (next === activeIntervention.intervention) {
      return
    }
    if (next.status === 'termine') {
      finishIntervention(next)
    } else {
      setActiveIntervention({ ...activeIntervention, intervention: next })
    }
  }

  /** Abandon : l'intervention s'achève sur une issue, effets compris. */
  const abandon = () => {
    if (activeIntervention === null) {
      return
    }
    if (activeIntervention.intervention.status === 'termine') {
      return
    }
    finishIntervention(abandonIntervention(activeIntervention.intervention))
  }

  /**
   * Retour à la carte depuis la vue de rue.
   *
   * Une intervention non terminée est abandonnée pour de bon : la part est
   * perdue, la confiance en prend une, la tension ne bouge pas. L'horloge
   * carte ne reprend que si elle tournait avant l'ouverture.
   */
  const closeStreet = () => {
    const wasRunning = wasRunningRef.current
    if (
      activeIntervention !== null &&
      activeIntervention.intervention.status !== 'termine'
    ) {
      finishIntervention(abandonIntervention(activeIntervention.intervention))
    }
    setStreetZoneId(null)
    setInterventionNotice(null)
    setActiveIntervention(null)
    resolvedRef.current = false
    wasRunningRef.current = false
    if (wasRunning && !over) {
      gameClock.start()
    }
  }

  return (
    <div
      className="app"
      data-theme={settings.preferences.theme}
      data-text-size={settings.preferences.textSize}
      data-contrast={settings.preferences.highContrast ? 'eleve' : 'normal'}
      data-motion={settings.preferences.reduceMotion ? 'reduit' : 'complet'}
      data-map-labels={settings.preferences.mapLabels ? 'on' : 'off'}
      data-stats={settings.preferences.statsDisplay}
    >
      <header className="topbar">
        <div className="topbar__title">
          <p className="topbar__eyebrow">Sécurité publique — maintien de l'ordre</p>
          <h1>Paris</h1>
          <p className="topbar__hint">
            {data.zones.length} arrondissements, zones potentielles de manifestation
          </p>
        </div>
        <div className="topbar__side">
          <GameClock
            clock={gameClock.clock}
            running={gameClock.running}
            onToggle={gameClock.toggle}
            onAdvance={gameClock.advance}
            // Le gel est celui de l'intervention : une fois la partie terminée,
            // l'écran de fin prend le relais et l'horloge se déverrouille, même
            // si une intervention était encore « active » en mémoire.
            locked={activeIntervention !== null && !over}
          />
          <ScoreMeter breakdown={score} />
          <BudgetMeter budget={game.budget} />
          <button
            type="button"
            className="topbar__settings"
            aria-expanded={settings.open}
            aria-controls={settings.open ? 'settings-panel' : undefined}
            onClick={settings.togglePanel}
            ref={settingsButtonRef}
          >
            Paramètres
          </button>
          <Legend />
        </div>
      </header>

      <StatsBar stats={game.stats} />

      <main className="board">
        <section className="board__map" aria-label="Carte des arrondissements de Paris">
          <ParisMap
            data={data}
            selectedId={selectedId}
            tensionByZone={tensionByZone}
            warningZones={gameTension.warnings}
            onSelect={setSelectedId}
            onOpenStreet={openStreet}
          />
        </section>

        <aside className="board__sidebar">
          <ZonePanel
            key={selected?.id ?? 'aucune'}
            zone={selected}
            onOpenStreet={openStreet}
          />
          <section className="sidebar__list" aria-labelledby="zone-list-title">
            <h2 id="zone-list-title">Zones</h2>
            <ZoneList
              zones={zones}
              selectedId={selectedId}
              warningIds={gameTension.warnings}
              onSelect={setSelectedId}
            />
          </section>
        </aside>

        {!over && streetZone ? (
          <StreetView
            key={streetZone.id}
            zone={streetZone}
            budget={game.budget}
            intervention={
              activeIntervention?.intervention.zoneId === streetZone.id
                ? activeIntervention.intervention
                : null
            }
            state={effectiveGame}
            record={
              activeIntervention?.intervention.zoneId === streetZone.id
                ? activeIntervention.record
                : null
            }
            notice={interventionNotice}
            onIntervene={(percent) => openFromStreet(streetZone.id, percent)}
            onPlace={place}
            onStart={start}
            onTick={tick}
            onAbandon={abandon}
            onClose={closeStreet}
          />
        ) : null}
      </main>

      {settings.open ? (
        <SettingsPanel
          id="settings-panel"
          preferences={settings.preferences}
          onChange={settings.setPreference}
          onReset={settings.resetPreferences}
          onClose={settings.closePanel}
          returnFocusTo={settingsButtonRef}
        />
      ) : null}

      {outcome === 'en-cours' ? null : (
        <GameOverDialog breakdown={score} outcome={outcome} onReplay={replay} />
      )}

      <footer className="attrib">
        <span>
          Données : Ville de Paris — Direction de l'Urbanisme —{' '}
          <abbr title="Open Database License">ODbL</abbr>
        </span>

        <span className="attrib__note">Fonctionne hors ligne — aucune ressource externe</span>
      </footer>
    </div>
  )
}
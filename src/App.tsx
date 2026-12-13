import { useMemo, useRef, useState } from 'react'
import { GameClock } from './components/GameClock'
import { StatsBar } from './components/StatsBar'
import { Legend } from './components/Legend'
import { ParisMap } from './components/ParisMap'
import { SettingsPanel } from './components/SettingsPanel'
import { ZoneList } from './components/ZoneList'
import { ZonePanel } from './components/ZonePanel'
import { isHotTension, loadMapData, type TensionLevel, type Zone } from './data/zones'
import { createInitialState } from './game/state'
import { useGameClock } from './game/useGameClock'
import { useGameTension } from './game/useGameTension'
import { useSettings } from './game/useSettings'
import { StreetView } from './scene/StreetView'

export default function App() {
  const data = useMemo(() => loadMapData(), [])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [streetZoneId, setStreetZoneId] = useState<number | null>(null)
  const game = useMemo(() => createInitialState(), [])
  const settings = useSettings()
  const gameClock = useGameClock(
    settings.preferences.clockSpeed,
    settings.preferences.startPaused,
  )
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  const zoneIds = useMemo(() => data.zones.map((zone) => zone.id), [data])
  const gameTension = useGameTension(gameClock.clock, game.stats, zoneIds)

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
          />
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
          <ZonePanel zone={selected} onOpenStreet={openStreet} />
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

        {streetZone ? (
          <StreetView
            key={streetZone.id}
            zone={streetZone}
            onClose={() => setStreetZoneId(null)}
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

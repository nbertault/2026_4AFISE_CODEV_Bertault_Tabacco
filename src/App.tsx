import { useMemo, useState } from 'react'
import { GameClock } from './components/GameClock'
import { Legend } from './components/Legend'
import { ParisMap } from './components/ParisMap'
import { ZoneList } from './components/ZoneList'
import { ZonePanel } from './components/ZonePanel'
import {
  HOT_TENSION,
  TENSION_LEVELS,
  isHotTension,
  loadMapData,
  type TensionLevel,
  type Zone,
} from './data/zones'
import { parseDevOptions, resolveTension, type DevOptions } from './dev/tension'
import { useGameClock } from './game/useGameClock'
import { StreetView } from './scene/StreetView'

export default function App() {
  const data = useMemo(() => loadMapData(), [])
  const [devOptions, setDevOptions] = useState<DevOptions>(() =>
    // TEMPORAIRE — surcharge de tension pour la démonstration.
    parseDevOptions(typeof window === 'undefined' ? '' : window.location.search),
  )
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [streetZoneId, setStreetZoneId] = useState<number | null>(null)
  const gameClock = useGameClock()

  const zones = useMemo(
    () =>
      data.zones.map((zone) => ({
        ...zone,
        tension: resolveTension(zone.id, zone.tension, devOptions),
      })),
    [data, devOptions],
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

  const streetZone = useMemo(() => {
    if (streetZoneId === null) {
      return null
    }
    const zone: Zone | undefined = zones.find((candidate) => candidate.id === streetZoneId)
    return zone && isHotTension(zone.tension) ? zone : null
  }, [zones, streetZoneId])

  const openStreet = (id: number) => {
    const zone = zones.find((candidate) => candidate.id === id)
    if (zone && isHotTension(zone.tension)) {
      setSelectedId(id)
      setStreetZoneId(id)
    }
  }

  const setLevelForSelected = (level: TensionLevel) => {
    if (selectedId === null) {
      return
    }
    setDevOptions((previous) => ({
      ...previous,
      global: null,
      byZone: { ...previous.byZone, [selectedId]: level },
    }))
  }

  const setLevelEverywhere = (level: TensionLevel) => {
    setDevOptions((previous) => ({ ...previous, global: level, byZone: {} }))
  }

  return (
    <div className="app">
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
          <Legend />
        </div>
      </header>

      <main className="board">
        <section className="board__map" aria-label="Carte des arrondissements de Paris">
          <ParisMap
            data={data}
            selectedId={selectedId}
            tensionByZone={tensionByZone}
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

      <footer className="attrib">
        <span>
          Données : Ville de Paris — Direction de l'Urbanisme —{' '}
          <abbr title="Open Database License">ODbL</abbr>
        </span>

        {devOptions.enabled ? (
          <span className="devtools" aria-label="Réglage de tension, temporaire">
            <span className="devtools__label">dev</span>
            {selected ? (
              <label className="devtools__field">
                Zone {selected.id.toString().padStart(2, '0')}
                <select
                  value={selected.tension}
                  onChange={(event) =>
                    setLevelForSelected(Number(event.target.value) as TensionLevel)
                  }
                >
                  {TENSION_LEVELS.map(({ level, label }) => (
                    <option key={level} value={level}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span className="devtools__field devtools__field--muted">
                sélectionnez une zone
              </span>
            )}
            <button type="button" onClick={() => setLevelEverywhere(0)}>
              Tout calme
            </button>
            <button type="button" onClick={() => setLevelEverywhere(HOT_TENSION)}>
              Tout en tension
            </button>
            <button type="button" onClick={() => setLevelEverywhere(3)}>
              Tout critique
            </button>
          </span>
        ) : (
          <span className="attrib__note">Fonctionne hors ligne — aucune ressource externe</span>
        )}
      </footer>
    </div>
  )
}

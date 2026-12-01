import { useMemo, useState } from 'react'
import { Legend } from './components/Legend'
import { ParisMap } from './components/ParisMap'
import { ZoneList } from './components/ZoneList'
import { ZonePanel } from './components/ZonePanel'
import { loadMapData } from './data/zones'

export default function App() {
  const data = useMemo(() => loadMapData(), [])
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const selected = data.zones.find((zone) => zone.id === selectedId) ?? null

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
        <Legend />
      </header>

      <main className="board">
        <section className="board__map" aria-label="Carte des arrondissements de Paris">
          <ParisMap data={data} selectedId={selectedId} onSelect={setSelectedId} />
        </section>

        <aside className="board__sidebar">
          <ZonePanel zone={selected} />
          <section className="sidebar__list" aria-labelledby="zone-list-title">
            <h2 id="zone-list-title">Zones</h2>
            <ZoneList
              zones={data.zones}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </section>
        </aside>
      </main>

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

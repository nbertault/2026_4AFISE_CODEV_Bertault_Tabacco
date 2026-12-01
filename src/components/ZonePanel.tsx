import {
  isHotTension,
  tensionLabel,
  tensionNote,
  type Zone,
} from '../data/zones'

interface ZonePanelProps {
  zone: Zone | null
  onOpenStreet: (id: number) => void
}

export function ZonePanel({ zone, onOpenStreet }: ZonePanelProps) {
  if (!zone) {
    return (
      <section className="zone-panel zone-panel--empty" aria-live="polite">
        <p className="zone-panel__eyebrow">Aucune zone</p>
        <p className="zone-panel__placeholder">
          Sélectionnez un arrondissement sur la carte ou dans la liste.
        </p>
      </section>
    )
  }

  const hot = isHotTension(zone.tension)

  return (
    <section className="zone-panel" aria-live="polite">
      <p className="zone-panel__eyebrow">
        Zone {zone.id.toString().padStart(2, '0')}
      </p>
      <h2 className="zone-panel__title">{zone.label}</h2>
      <p className="zone-panel__name">{zone.name}</p>

      <dl className="zone-panel__facts">
        <div>
          <dt>Surface</dt>
          <dd>{zone.surfaceHa.toLocaleString('fr-FR')} ha</dd>
        </div>
        <div>
          <dt>Tension</dt>
          <dd>
            <span className="tension" data-level={zone.tension}>
              <span className="tension__bars" aria-hidden="true">
                <i data-on={zone.tension >= 1} />
                <i data-on={zone.tension >= 2} />
                <i data-on={zone.tension >= 3} />
              </span>
              <span className="tension__text">{tensionLabel(zone.tension)}</span>
            </span>
          </dd>
        </div>
      </dl>

      <p className="zone-panel__note">{tensionNote(zone.tension)}</p>

      {hot ? (
        <>
          <button
            type="button"
            className="zone-panel__street"
            onClick={() => onOpenStreet(zone.id)}
          >
            Descendre dans la rue
          </button>
          <p className="zone-panel__hint">
            ou double-cliquez directement sur la zone.
          </p>
        </>
      ) : null}
    </section>
  )
}

import type { Zone } from '../data/zones'

interface ZonePanelProps {
  zone: Zone | null
}

export function ZonePanel({ zone }: ZonePanelProps) {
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
              <span className="tension__text">
                {zone.tension === 0 ? 'Calme' : `Niveau ${zone.tension}`}
              </span>
            </span>
          </dd>
        </div>
      </dl>

      <p className="zone-panel__note">
        Aucune manifestation en cours. Les états de tension arriveront avec la
        version suivante.
      </p>
    </section>
  )
}

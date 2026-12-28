import {
  isHotTension,
  tensionLabel,
  tensionNote,
  type Zone,
} from '../data/zones'

interface ZonePanelProps {
  zone: Zone | null
  /** Ouvre la vue de rue : seul point d'entrée des interventions. */
  onOpenStreet: (id: number) => void
}

/**
 * Panneau de la zone sélectionnée.
 *
 * Une zone chaude n'expose qu'une action — « Descendre dans la rue » : la vue
 * de rue est le seul foyer des interventions, du choix de la part du budget au
 * bilan. Le double-clic sur la carte ouvre la même vue ; le geste souris n'est
 * jamais le seul chemin.
 */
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
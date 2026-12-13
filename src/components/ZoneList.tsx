import { ordinalArrondissement, tensionLabel, type Zone } from '../data/zones'

interface ZoneListProps {
  zones: Zone[]
  selectedId: number | null
  /** Zones dont le prochain changement est annoncé par le renseignement. */
  warningIds: ReadonlySet<number>
  onSelect: (id: number) => void
}

export function ZoneList({ zones, selectedId, warningIds, onSelect }: ZoneListProps) {
  return (
    <ul className="zone-list">
      {zones.map((zone) => {
        const isSelected = zone.id === selectedId
        const isWarned = warningIds.has(zone.id)
        return (
          <li key={zone.id}>
            <button
              type="button"
              className="zone-list__item"
              aria-pressed={isSelected}
              data-selected={isSelected}
              onClick={() => onSelect(zone.id)}
            >
              <span className="zone-list__num">{ordinalArrondissement(zone.id)}</span>
              <span className="zone-list__name">{zone.name}</span>
              {/* La carte encode la tension par la couleur : la liste doit la
                  dire en toutes lettres, sinon l'information est inaccessible
                  au clavier et au lecteur d'écran. */}
              <span className="zone-list__tension" data-level={zone.tension}>
                {tensionLabel(zone.tension)}
              </span>
              {/* Même règle pour l'anticipation : la carte clignote, la liste
                  nomme l'annonce, sans quoi elle n'existerait que pour les
                  yeux. */}
              {isWarned ? (
                <span
                  className="zone-list__warning"
                  role="img"
                  aria-label="Changement imminent"
                />
              ) : null}
            </button>
          </li>
        )
      })}
    </ul>
  )
}

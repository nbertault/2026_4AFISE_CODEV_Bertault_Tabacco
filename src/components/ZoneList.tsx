import { ordinalArrondissement, type Zone } from '../data/zones'

interface ZoneListProps {
  zones: Zone[]
  selectedId: number | null
  onSelect: (id: number) => void
}

export function ZoneList({ zones, selectedId, onSelect }: ZoneListProps) {
  return (
    <ul className="zone-list">
      {zones.map((zone) => {
        const isSelected = zone.id === selectedId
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
            </button>
          </li>
        )
      })}
    </ul>
  )
}

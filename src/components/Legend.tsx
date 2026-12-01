const LEVELS = [
  { level: 0, label: 'Calme' },
  { level: 1, label: 'Vigilance' },
  { level: 2, label: 'Tension' },
  { level: 3, label: 'Critique' },
]

export function Legend() {
  return (
    <div className="legend" aria-label="Légende des niveaux de tension">
      <p className="legend__title">Niveau de tension</p>
      <ul className="legend__list">
        {LEVELS.map(({ level, label }) => (
          <li key={level} className="legend__item" data-level={level}>
            <span className="legend__swatch" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </div>
  )
}

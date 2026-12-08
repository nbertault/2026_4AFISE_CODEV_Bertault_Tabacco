import { TENSION_LEVELS } from '../data/zones'

export function Legend() {
  return (
    <div className="legend" aria-label="Légende des niveaux de tension">
      <p className="legend__title">Niveau de tension</p>
      <ul className="legend__list">
        {TENSION_LEVELS.map(({ level, label }) => (
          <li key={level} className="legend__item" data-level={level}>
            <span className="legend__swatch" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
      {/* Le clignotement est une annonce, pas un niveau : il se lit à part. */}
      <p className="legend__hint">
        <span className="legend__blink" aria-hidden="true" />
        Zone qui clignote : changement annoncé par le renseignement
      </p>
    </div>
  )
}

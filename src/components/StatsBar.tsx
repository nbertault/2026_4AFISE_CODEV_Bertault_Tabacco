import {
  STAT_IDS,
  STAT_LABELS,
  STAT_NOTES,
  statLevel,
  statLevelLabel,
  statRatio,
  type PlayerStats,
} from '../game/stats'

interface StatsBarProps {
  stats: PlayerStats
}

/**
 * Bande des statistiques du joueur.
 *
 * La valeur et le palier sont écrits en clair, donc lisibles au lecteur
 * d'écran ; la jauge ne fait que redoubler l'information visuellement et reste
 * `aria-hidden` pour éviter de lire deux fois le même chiffre.
 */
export function StatsBar({ stats }: StatsBarProps) {
  return (
    <section className="stats" aria-label="État du joueur">
      <dl className="stats__list">
        {STAT_IDS.map((id) => {
          const value = stats[id]
          return (
            <div className="stats__item" key={id} data-level={statLevel(value)}>
              <dt className="stats__term">
                <span className="stats__label">{STAT_LABELS[id]}</span>
                <span className="stats__note">{STAT_NOTES[id]}</span>
              </dt>
              <dd className="stats__readout">
                <span className="stats__value">{value}</span>
                <span className="stats__level">{statLevelLabel(value)}</span>
                <span className="stats__gauge" aria-hidden="true">
                  <span
                    className="stats__fill"
                    style={{ width: `${statRatio(value) * 100}%` }}
                  />
                </span>
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}

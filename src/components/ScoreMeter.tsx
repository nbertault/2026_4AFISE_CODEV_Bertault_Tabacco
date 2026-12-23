import { START_CLOCK, advanceTicks } from '../game/clock'
import { noteLevel, type ScoreBreakdown } from '../game/score'
import { statLevelLabel } from '../game/stats'

interface ScoreMeterProps {
  breakdown: ScoreBreakdown
}

/**
 * Note de la partie, dans la barre supérieure.
 *
 * Le chiffre et son palier sont écrits en clair : la jauge ne fait que les
 * redoubler visuellement et reste `aria-hidden`, pour ne pas lire deux fois la
 * même information. Rien n'est en `aria-live` : la note bouge à chaque pas et
 * l'annoncer en continu rendrait la page inutilisable.
 *
 * Le jour affiché est daté depuis `ticks`, la valeur qui pilote aussi la jauge,
 * et non depuis l'horloge du joueur : une fois la partie finie, l'horloge est en
 * pause un pas plus loin que le score, et les deux affichages se
 * contrediraient.
 *
 * La note n'est pas une préférence : elle ne se règle nulle part, elle se lit.
 */
export function ScoreMeter({ breakdown }: ScoreMeterProps) {
  const { note, ticks, horizon, critical } = breakdown
  const level = noteLevel(note)
  const day = advanceTicks(START_CLOCK, ticks).day
  const lastDay = advanceTicks(START_CLOCK, horizon).day
  const progress = horizon > 0 ? Math.min(1, ticks / horizon) : 0

  return (
    <section className="score" aria-label="Score de la partie" data-level={level}>
      <p className="score__head">
        <span className="score__label">Note</span>
        <span className="score__value" data-level={level}>
          {note}
        </span>
        <span className="score__max">/ 100</span>
        <span className="score__level" data-level={level}>
          {statLevelLabel(note)}
        </span>
      </p>

      <div className="score__gauge" aria-hidden="true">
        <div className="score__fill" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      <p className="score__detail">
        <span className="score__day">{`Jour ${day} / ${lastDay}`}</span>
        {critical > 0 ? (
          <span className="score__critical">
            {`${critical} zone${critical > 1 ? 's' : ''} critique${critical > 1 ? 's' : ''}`}
          </span>
        ) : null}
      </p>
    </section>
  )
}

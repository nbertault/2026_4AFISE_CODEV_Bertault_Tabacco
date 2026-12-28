import { formatClock, formatDay, type GameClock as GameClockValue } from '../game/clock'

interface GameClockProps {
  clock: GameClockValue
  running: boolean
  onToggle: () => void
  onAdvance: (minutes: number) => void
  /**
   * Horloge gelée : une intervention tient le temps de jeu en suspend. Les
   * commandes sont désactivées pluttôt que masquées, et la raison est écrite :
   * le joueur comprend que la carte attend la fin de l'intervention.
   */
  locked?: boolean
}

/**
 * Horloge de jeu : jour, heure, pause et avance manuelle.
 *
 * L'affichage n'est volontairement pas en `aria-live` : l'heure change toutes
 * les cinq secondes, l'annoncer en continu rendrait la page inutilisable au
 * lecteur d'écran. Les commandes, elles, sont des boutons ordinaires.
 */
export function GameClock({ clock, running, onToggle, onAdvance, locked = false }: GameClockProps) {
  return (
    <section
      className="game-clock"
      aria-label="Horloge de jeu"
      data-locked={locked ? 'true' : 'false'}
    >
      <p className="game-clock__value">
        <span className="game-clock__day">{formatDay(clock)}</span>
        <span className="game-clock__time">{formatClock(clock)}</span>
      </p>
      <div className="game-clock__controls">
        <button type="button" onClick={onToggle} disabled={locked}>
          {running ? 'Pause' : 'Reprendre'}
        </button>
        <button
          type="button"
          onClick={() => onAdvance(60)}
          aria-label="Avancer d'une heure"
          disabled={locked}
        >
          +1 h
        </button>
      </div>
      {locked ? (
        <p className="game-clock__frozen" role="status">
          Temps gelé pendant l'intervention
        </p>
      ) : null}
    </section>
  )
}

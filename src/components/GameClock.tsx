import { formatClock, formatDay, type GameClock as GameClockValue } from '../game/clock'

interface GameClockProps {
  clock: GameClockValue
  running: boolean
  onToggle: () => void
  onAdvance: (minutes: number) => void
}

/**
 * Horloge de jeu : jour, heure, pause et avance manuelle.
 *
 * L'affichage n'est volontairement pas en `aria-live` : l'heure change toutes
 * les cinq secondes, l'annoncer en continu rendrait la page inutilisable au
 * lecteur d'écran. Les commandes, elles, sont des boutons ordinaires.
 */
export function GameClock({ clock, running, onToggle, onAdvance }: GameClockProps) {
  return (
    <section className="game-clock" aria-label="Horloge de jeu">
      <p className="game-clock__value">
        <span className="game-clock__day">{formatDay(clock)}</span>
        <span className="game-clock__time">{formatClock(clock)}</span>
      </p>
      <div className="game-clock__controls">
        <button type="button" onClick={onToggle}>
          {running ? 'Pause' : 'Reprendre'}
        </button>
        <button
          type="button"
          onClick={() => onAdvance(60)}
          aria-label="Avancer d'une heure"
        >
          +1 h
        </button>
      </div>
    </section>
  )
}

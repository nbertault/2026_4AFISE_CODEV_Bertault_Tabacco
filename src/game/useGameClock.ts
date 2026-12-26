import { useCallback, useEffect, useState } from 'react'
import { tickIntervalMs, type ClockRhythm } from './balance'
import {
  MINUTES_PER_TICK,
  START_CLOCK,
  advanceClock,
  type GameClock,
} from './clock'

export interface GameClockHandle {
  clock: GameClock
  running: boolean
  /** Bascule pause / reprise. */
  toggle: () => void
  /** Avance manuellement, sans attendre le prochain pas. */
  advance: (minutes: number) => void
  /** Arrête l'horloge : appelé quand la partie est terminée. */
  stop: () => void
  /** Relance l'horloge : reprise après le gel d'une intervention. */
  start: () => void
  /** Repart de l'heure de départ, pour une nouvelle partie. */
  reset: () => void
}

/**
 * Fait tourner l'horloge de jeu.
 *
 * Le hook ne porte aucune règle : il ne fait qu'appeler `advanceClock` à
 * intervalle. Toute la logique temporelle reste dans `clock.ts`, donc testable
 * sans rendu React. Le rythme choisi par le joueur ne change que l'espacement
 * réel entre deux pas, jamais les minutes ajoutées à chacun.
 *
 * `startPaused` n'est lu qu'au premier rendu : la préférence décide de l'état
 * d'arrivée, elle ne met pas en pause une partie déjà lancée quand le joueur la
 * coche. Faute de rechargement, le bouton pause / reprise reste le seul maître.
 * `reset` fait exception : une nouvelle partie repart de l'état d'arrivée, donc
 * de la préférence, comme un rechargement.
 */
export function useGameClock(rhythm: ClockRhythm = 'normal', startPaused = false): GameClockHandle {
  const [clock, setClock] = useState<GameClock>(START_CLOCK)
  const [running, setRunning] = useState(() => !startPaused)

  useEffect(() => {
    if (!running) {
      return
    }
    const id = window.setInterval(() => {
      setClock((current) => advanceClock(current, MINUTES_PER_TICK))
    }, tickIntervalMs(rhythm))
    return () => window.clearInterval(id)
  }, [running, rhythm])

  const toggle = useCallback(() => setRunning((value) => !value), [])

  const advance = useCallback((minutes: number) => {
    setClock((current) => advanceClock(current, minutes))
  }, [])

  const stop = useCallback(() => setRunning(false), [])

  const start = useCallback(() => setRunning(true), [])

  const reset = useCallback(() => {
    setClock(START_CLOCK)
    setRunning(!startPaused)
  }, [startPaused])

  return { clock, running, toggle, advance, stop, start, reset }
}

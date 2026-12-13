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

  return { clock, running, toggle, advance }
}

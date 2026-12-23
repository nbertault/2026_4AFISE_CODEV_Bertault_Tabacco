/**
 * Horloge de jeu.
 *
 * Le temps est une valeur absolue, jamais une accumulation d'effets : on le
 * manipule par des fonctions pures, ce qui rend la simulation testable sans
 * navigateur et sans faux timers.
 *
 * Le rythme et le point de départ sont des réglages : ils vivent dans
 * `balance.ts`.
 */

import { MINUTES_PER_TICK, START_DAY, START_MINUTES, TICK_INTERVAL_MS } from './balance'

export { MINUTES_PER_TICK, TICK_INTERVAL_MS }

/** Une journée de jeu, en minutes. */
export const MINUTES_PER_DAY = 24 * 60

/** Pas de simulation par journée de jeu. */
export const TICKS_PER_DAY = MINUTES_PER_DAY / MINUTES_PER_TICK

export interface GameClock {
  /** Numéro du jour, à partir de 1. */
  day: number
  /** Minutes écoulées depuis minuit, entre 0 et 1439. */
  minutes: number
}

/** Début de partie, recopié depuis les réglages. */
export const START_CLOCK: GameClock = { day: START_DAY, minutes: START_MINUTES }

/** Convertit l'horloge en minutes depuis le début de la partie. */
export function totalMinutes(clock: GameClock): number {
  return (clock.day - 1) * MINUTES_PER_DAY + clock.minutes
}

/** Reconstruction inverse : total de minutes → jour + heure. */
export function clockFromTotal(total: number): GameClock {
  const safe = Math.max(0, Math.floor(total))
  return {
    day: Math.floor(safe / MINUTES_PER_DAY) + 1,
    minutes: safe % MINUTES_PER_DAY,
  }
}

/**
 * Avance l'horloge d'un nombre de minutes.
 *
 * Un pas nul ou négatif est ignoré : l'horloge ne recule jamais. Le passage de
 * minuit incrémente le jour.
 */
export function advanceClock(clock: GameClock, minutes: number): GameClock {
  const step = Math.max(0, Math.floor(minutes))
  if (step === 0) {
    return clock
  }
  return clockFromTotal(totalMinutes(clock) + step)
}

/**
 * Horloge décalée d'un nombre de pas de simulation.
 *
 * Sert à dater un instant de la partie à partir de son numéro de pas, sans
 * passer par l'horloge affichée : la note, la jauge et l'écran de fin datent
 * ainsi le même instant, même si la partie est terminée et que l'horloge du
 * joueur a été mise en pause un pas plus loin.
 */
export function advanceTicks(clock: GameClock, ticks: number): GameClock {
  const steps = Math.max(0, Math.floor(ticks))
  return clockFromTotal(totalMinutes(clock) + steps * MINUTES_PER_TICK)
}

/**
 * Nombre de pas de simulation accomplis depuis le début de la partie.
 *
 * On le calcule sur le temps écoulé, jamais sur un compteur d'événements : le
 * bouton « +1 h » saute de deux pas d'un coup, et un compteur n'en verrait
 * qu'un seul. Un pas entamé ne compte pas.
 */
export function elapsedTicks(clock: GameClock): number {
  const elapsed = totalMinutes(clock) - totalMinutes(START_CLOCK)
  return Math.max(0, Math.floor(elapsed / MINUTES_PER_TICK))
}

/** « 08:30 », « 00:05 ». */
export function formatClock(clock: GameClock): string {
  const hours = Math.floor(clock.minutes / 60)
  const mins = clock.minutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

/** Libellé court du jour : « Jour 1 ». */
export function formatDay(clock: GameClock): string {
  return `Jour ${clock.day}`
}

import { describe, expect, it } from 'vitest'
import { START_DAY, START_MINUTES } from './balance'
import {
  MINUTES_PER_DAY,
  MINUTES_PER_TICK,
  START_CLOCK,
  advanceClock,
  advanceTicks,
  clockFromTotal,
  elapsedTicks,
  formatClock,
  formatDay,
  totalMinutes,
  type GameClock,
} from './clock'

function clock(day: number, hours: number, minutes = 0): GameClock {
  return { day, minutes: hours * 60 + minutes }
}

describe('horloge de jeu', () => {
  it('commence au point de départ des réglages', () => {
    expect(START_CLOCK.day).toBe(START_DAY)
    expect(START_CLOCK.minutes).toBe(START_MINUTES)
    expect(formatDay(START_CLOCK)).toBe(`Jour ${START_DAY}`)
  })

  it('avance d’un pas de simulation', () => {
    const start = clock(START_DAY, 8)
    expect(advanceClock(start, MINUTES_PER_TICK)).toEqual(
      clock(START_DAY, 8, MINUTES_PER_TICK),
    )
  })

  it('franchit minuit et incrémente le jour', () => {
    expect(advanceClock(clock(1, 23, 45), 30)).toEqual(clock(2, 0, 15))
  })

  it('ne recule jamais', () => {
    const start = clock(3, 12)
    expect(advanceClock(start, 0)).toBe(start)
    expect(advanceClock(start, -90)).toBe(start)
  })

  it('ignore une avance fractionnaire', () => {
    expect(advanceClock(clock(1, 8), 30.9)).toEqual(clock(1, 8, 30))
  })

  it('conserve l’heure sur une journée entière', () => {
    expect(advanceClock(clock(1, 9, 15), MINUTES_PER_DAY)).toEqual(clock(2, 9, 15))
  })

  it('fait l’aller-retour total ↔ horloge', () => {
    for (const sample of [clock(1, 0), clock(1, 8), clock(7, 23, 59), clock(20, 12, 30)]) {
      expect(clockFromTotal(totalMinutes(sample))).toEqual(sample)
    }
  })

  it('borne le total à zéro', () => {
    expect(clockFromTotal(-120)).toEqual(clock(1, 0))
    expect(totalMinutes(clock(1, 0))).toBe(0)
  })

  it('formate avec des zéros de tête', () => {
    expect(formatClock(clock(1, 0, 5))).toBe('00:05')
    expect(formatClock(clock(1, 9, 0))).toBe('09:00')
    expect(formatClock(clock(4, 23, 59))).toBe('23:59')
  })

  it('avance strictement le total de minutes', () => {
    const start = clock(2, 10)
    const later = advanceClock(start, 5 * 60)
    expect(totalMinutes(later)).toBe(totalMinutes(start) + 300)
  })
})

describe('date d’un pas de simulation', () => {
  it('date le pas zéro sur le départ', () => {
    expect(advanceTicks(START_CLOCK, 0)).toEqual(START_CLOCK)
  })

  it('ajoute une demi-heure par pas et franchit minuit', () => {
    expect(advanceTicks(clock(1, 23, 45), 1)).toEqual(clock(2, 0, 15))
    expect(advanceTicks(START_CLOCK, 35)).toEqual(clock(2, 1, 30))
  })

  it('ignore un nombre de pas négatif', () => {
    expect(advanceTicks(START_CLOCK, -5)).toEqual(START_CLOCK)
  })
})

describe('pas de simulation accomplis', () => {
  it('vaut zéro au début de la partie', () => {
    expect(elapsedTicks(START_CLOCK)).toBe(0)
    expect(elapsedTicks(clock(1, 8, 29))).toBe(0)
  })

  it('compte un pas par demi-heure écoulée', () => {
    expect(elapsedTicks(advanceClock(START_CLOCK, MINUTES_PER_TICK))).toBe(1)
    expect(elapsedTicks(advanceClock(START_CLOCK, 3 * MINUTES_PER_TICK))).toBe(3)
  })

  it('compte deux pas sur un saut d’une heure', () => {
    // Le cas que rate un compteur d'événements : un seul appel, deux pas.
    expect(elapsedTicks(advanceClock(START_CLOCK, 60))).toBe(2)
  })

  it('ignore le pas entamé', () => {
    expect(elapsedTicks(advanceClock(START_CLOCK, 59))).toBe(1)
    expect(elapsedTicks(advanceClock(START_CLOCK, 61))).toBe(2)
  })

  it('ne descend jamais sous zéro', () => {
    expect(elapsedTicks(clock(1, 0))).toBe(0)
    expect(elapsedTicks(clock(1, 7, 59))).toBe(0)
  })

  it('continue de compter après minuit et sur plusieurs jours', () => {
    expect(elapsedTicks(clock(2, 8))).toBe(MINUTES_PER_DAY / MINUTES_PER_TICK)
    expect(elapsedTicks(clock(3, 8))).toBe((2 * MINUTES_PER_DAY) / MINUTES_PER_TICK)
  })
})

import { describe, expect, it } from 'vitest'
import {
  MINUTES_PER_DAY,
  START_CLOCK,
  advanceClock,
  clockFromTotal,
  formatClock,
  formatDay,
  totalMinutes,
  type GameClock,
} from './clock'

function clock(day: number, hours: number, minutes = 0): GameClock {
  return { day, minutes: hours * 60 + minutes }
}

describe('horloge de jeu', () => {
  it('commence le jour 1 à 08:00', () => {
    expect(START_CLOCK).toEqual(clock(1, 8))
    expect(formatDay(START_CLOCK)).toBe('Jour 1')
    expect(formatClock(START_CLOCK)).toBe('08:00')
  })

  it('avance d’un pas de trente minutes', () => {
    expect(advanceClock(clock(1, 8), 30)).toEqual(clock(1, 8, 30))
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

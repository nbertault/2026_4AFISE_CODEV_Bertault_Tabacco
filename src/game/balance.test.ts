import { describe, expect, it } from 'vitest'
import { CLOCK_SPEED_FACTORS, TICK_INTERVAL_MS, tickIntervalMs } from './balance'

describe('rythme de l’horloge', () => {
  it('donne le pas nominal sur « normal »', () => {
    expect(tickIntervalMs('normal')).toBe(TICK_INTERVAL_MS)
  })

  it('ordonne les rythmes du plus lent au plus rapide', () => {
    expect(tickIntervalMs('lent')).toBeGreaterThan(tickIntervalMs('normal'))
    expect(tickIntervalMs('normal')).toBeGreaterThan(tickIntervalMs('rapide'))
  })

  it('garde un intervalle strictement positif', () => {
    for (const factor of Object.values(CLOCK_SPEED_FACTORS)) {
      expect(factor).toBeGreaterThan(0)
    }
  })
})

import { describe, expect, it } from 'vitest'
import { createRandom, mixSeed, randomFor } from './random'

function draw(seed: number, count: number): number[] {
  const random = createRandom(seed)
  return Array.from({ length: count }, () => random())
}

describe('aléatoire déterministe', () => {
  it('rejoue exactement la même suite pour une graine donnée', () => {
    expect(draw(42, 8)).toEqual(draw(42, 8))
  })

  it('produit des suites différentes pour des graines différentes', () => {
    expect(draw(42, 8)).not.toEqual(draw(43, 8))
  })

  it('reste dans l’intervalle [0, 1)', () => {
    for (const value of draw(7, 500)) {
      expect(value).toBeGreaterThanOrEqual(0)
      expect(value).toBeLessThan(1)
    }
  })

  it('n’est pas constant : la suite bouge', () => {
    const values = draw(1, 20)
    expect(new Set(values).size).toBeGreaterThan(15)
  })

  it('mélange la graine de façon stable', () => {
    expect(mixSeed(1, 2, 3)).toBe(mixSeed(1, 2, 3))
  })

  it('distingue l’ordre des composantes de la graine', () => {
    expect(mixSeed(1, 2)).not.toBe(mixSeed(2, 1))
  })

  it('distingue chaque composante', () => {
    expect(mixSeed(1, 2, 3)).not.toBe(mixSeed(1, 2, 4))
  })

  it('accepte les entiers négatifs et rend une graine non signée', () => {
    const seed = mixSeed(-1, -2)
    expect(Number.isInteger(seed)).toBe(true)
    expect(seed).toBeGreaterThanOrEqual(0)
    expect(seed).toBeLessThanOrEqual(0xffffffff)
  })

  it('dérive un tirage stable par combinaison', () => {
    expect(randomFor(2026, 3, 11)).toBe(randomFor(2026, 3, 11))
    expect(randomFor(2026, 3, 11)).not.toBe(randomFor(2026, 3, 12))
  })

  it('donne le même premier tirage que le générateur équivalent', () => {
    expect(randomFor(99, 5)).toBe(createRandom(mixSeed(99, 5))())
  })
})

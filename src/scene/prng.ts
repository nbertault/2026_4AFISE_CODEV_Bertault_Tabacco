/**
 * Générateur pseudo-aléatoire déterministe.
 *
 * Chaque arrondissement produit la même rue à chaque chargement : la scène doit
 * être reproductible, donc le générateur est semé et sans état global.
 */

export type Rng = () => number

/** mulberry32 : 32 bits d'état, distribution correcte pour un usage visuel. */
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function range(rng: Rng, min: number, max: number): number {
  return min + rng() * (max - min)
}

export function intRange(rng: Rng, min: number, max: number): number {
  return Math.floor(range(rng, min, max + 1))
}

export function chance(rng: Rng, probability: number): boolean {
  return rng() < probability
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** Arrondit au dixième de mètre, pour garder des scènes comparables en test. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10
}

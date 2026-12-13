/**
 * Aléatoire déterministe.
 *
 * La simulation doit être reproductible : une zone doit rendre exactement la
 * même tension à chaque chargement, et les tests de la boucle de jeu ne doivent
 * pas dépendre du hasard. On n'utilise donc jamais `Math.random`, mais un
 * générateur à graine, pur et testable.
 */

/**
 * Entrelace plusieurs entiers en une graine 32 bits (FNV-1a).
 *
 * Permet de dériver un tirage par (graine, pas de temps, zone) sans transporter
 * d'état : la même combinaison redonne toujours la même graine.
 */
export function mixSeed(...parts: readonly number[]): number {
  let hash = 0x811c9dc5
  for (const part of parts) {
    let value = Math.trunc(part) | 0
    for (let byte = 0; byte < 4; byte += 1) {
      hash = Math.imul(hash ^ (value & 0xff), 0x01000193) >>> 0
      value >>>= 8
    }
  }
  return hash >>> 0
}

/** Générateur pseudo-aléatoire à graine (mulberry32), valeurs dans [0, 1). */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000
  }
}

/** Premier tirage d'une combinaison, sans conserver de générateur. */
export function randomFor(seed: number, ...parts: readonly number[]): number {
  return createRandom(mixSeed(seed, ...parts))()
}

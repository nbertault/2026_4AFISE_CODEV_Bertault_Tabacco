import { useMemo } from 'react'
import { DEFAULT_SEED, GAME_HORIZON_TICKS } from './balance'
import { elapsedTicks, type GameClock } from './clock'
import { scoreBreakdown, type ScoreBreakdown } from './score'
import type { PlayerStats } from './stats'

/**
 * Score de la partie à l'instant présent.
 *
 * Même principe que la tension : rien n'est accumulé en state React, tout est
 * recalculé depuis le début de la partie. Le score affiché ne peut donc pas
 * dériver de la simulation, et deux rendus successifs donnent le même chiffre.
 *
 * Seule la confiance entre dans le calcul, comme dans `score.ts` : les effectifs
 * restent réservés aux actions.
 */
export function useGameScore(
  clock: GameClock,
  stats: PlayerStats,
  zoneIds: readonly number[],
  seed: number = DEFAULT_SEED,
): ScoreBreakdown {
  const ticks = elapsedTicks(clock)
  const { confiance } = stats

  return useMemo(
    () =>
      scoreBreakdown(ticks, zoneIds, confiance, {
        horizon: GAME_HORIZON_TICKS,
        seed,
      }),
    [ticks, zoneIds, confiance, seed],
  )
}

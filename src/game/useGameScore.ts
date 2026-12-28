import { useMemo } from 'react'
import { DEFAULT_SEED, GAME_HORIZON_TICKS } from './balance'
import { elapsedTicks, type GameClock } from './clock'
import type { InterventionRecord } from './effects'
import { scoreBreakdown, type ScoreBreakdown } from './score'
import { INITIAL_STATS, type PlayerStats } from './stats'
import { countAnnouncements, type TensionShift } from './tension'

/**
 * Score de la partie à l'instant présent.
 *
 * Même principe que la tension : rien n'est accumulé en state React, tout est
 * recalculé depuis le début de la partie. Le score affiché ne peut donc pas
 * dériver de la simulation, et deux rendus successifs donnent le même chiffre.
 *
 * Le repli repart de la confiance initiale et rejoue les effets des interventions
 * (`shifts`), exactement comme la tension affichée. Le journal d'interventions
 * alimente la réactivité : le nombre d'annonces reçues est compté sur la même
 * trajectoire, pour que le dénominateur mesure bien ce que le joueur a eu
 * l'occasion de voir.
 *
 * Seule la confiance entre dans le calcul, comme dans `score.ts` : les effectifs
 * restent réservés aux actions.
 */
export function useGameScore(
  clock: GameClock,
  stats: PlayerStats,
  zoneIds: readonly number[],
  seed: number = DEFAULT_SEED,
  shifts: readonly TensionShift[] = [],
  interventions: readonly InterventionRecord[] = [],
): ScoreBreakdown {
  const ticks = elapsedTicks(clock)
  const { renseignement } = stats
  // Le décompte des annonces s'arrête à l'horizon, comme le score : au-delà, la
  // partie est finie et rien de plus n'est annoncé.
  const capped = Math.min(ticks, GAME_HORIZON_TICKS)

  return useMemo(() => {
    const announcements = countAnnouncements(
      zoneIds,
      capped,
      INITIAL_STATS.confiance,
      seed,
      shifts,
      renseignement,
    )
    return scoreBreakdown(ticks, zoneIds, INITIAL_STATS.confiance, {
      horizon: GAME_HORIZON_TICKS,
      seed,
      shifts,
      interventions,
      announcements,
    })
  }, [ticks, capped, zoneIds, seed, shifts, interventions, renseignement])
}
import { useMemo } from 'react'
import { elapsedTicks, type GameClock } from './clock'
import { INITIAL_STATS, type PlayerStats } from './stats'
import {
  DEFAULT_SEED,
  LEAD_MAX,
  NO_WARNINGS,
  leadTicks,
  nextChanges,
  tensionAt,
  warnedZones,
  type TensionMap,
  type TensionShift,
} from './tension'

export interface GameTension {
  /** Niveau courant de chaque zone. */
  tension: TensionMap
  /** Zones dont le prochain changement est assez proche pour être annoncé. */
  warnings: ReadonlySet<number>
}

/**
 * Tension courante, et zones qui vont changer.
 *
 * Rien n'est stocké : la tension est une fonction du temps écoulé, de la graine
 * et des effets publiés par les interventions (`shifts`). L'anticipation est une
 * fonction du renseignement, appliquée à un regard en avant de `LEAD_MAX` pas sur
 * la simulation.
 *
 * Le repli de tension repart de la confiance initiale : chaque intervention
 * publiée remplace la confiance à partir de son pas, et modifie la tension des
 * zones visées. Les prévisions (`warnings`) lisent, elles, la confiance courante.
 *
 * Seule la confiance entre dans les probabilités, seul le renseignement dans
 * l'avance : les effectifs ne sont lus nulle part ici.
 */
export function useGameTension(
  clock: GameClock,
  stats: PlayerStats,
  zoneIds: readonly number[],
  seed: number = DEFAULT_SEED,
  shifts: readonly TensionShift[] = [],
): GameTension {
  const ticks = elapsedTicks(clock)
  const { confiance, renseignement } = stats

  const tension = useMemo(
    () => tensionAt(ticks, zoneIds, INITIAL_STATS.confiance, seed, shifts),
    [ticks, zoneIds, seed, shifts],
  )

  const warnings = useMemo(() => {
    if (leadTicks(renseignement) === 0) {
      return NO_WARNINGS
    }
    const offsets = nextChanges(tension, confiance, zoneIds, ticks, LEAD_MAX, seed)
    return warnedZones(offsets, renseignement)
  }, [tension, confiance, zoneIds, ticks, renseignement, seed])

  return { tension, warnings }
}

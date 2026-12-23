import { useMemo } from 'react'
import { elapsedTicks, type GameClock } from './clock'
import type { PlayerStats } from './stats'
import {
  DEFAULT_SEED,
  LEAD_MAX,
  NO_WARNINGS,
  leadTicks,
  nextChanges,
  tensionAt,
  warnedZones,
  type TensionMap,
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
 * Rien n'est stocké : la tension est une fonction du temps écoulé et de la
 * confiance. L'anticipation est une fonction du renseignement, appliquée à un
 * regard en avant de `LEAD_MAX` pas sur la simulation.
 *
 * Seule la confiance entre dans les probabilités, seul le renseignement dans
 * l'avance : les effectifs ne sont lus nulle part ici.
 */
export function useGameTension(
  clock: GameClock,
  stats: PlayerStats,
  zoneIds: readonly number[],
  seed: number = DEFAULT_SEED,
): GameTension {
  const ticks = elapsedTicks(clock)
  const { confiance, renseignement } = stats

  const tension = useMemo(
    () => tensionAt(ticks, zoneIds, confiance, seed),
    [ticks, zoneIds, confiance, seed],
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

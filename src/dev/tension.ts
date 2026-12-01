import type { TensionLevel } from '../data/zones'
import { EXPECTED_ZONE_COUNT } from '../data/zones'

/**
 * TEMPORAIRE — surcharge de tension pour la démonstration.
 *
 * La mécanique de jeu n'existe pas encore : sans cela, aucune zone ne peut
 * devenir « chaude » et la vue de rue serait inatteignable. À supprimer dès que
 * la vraie boucle de jeu est en place.
 *
 *   ?tension=3           toutes les zones au niveau 3
 *   ?tension=3&zone=11   seulement le 11e
 *   ?dev=1               affiche le bandeau de réglage
 */

export interface DevOptions {
  enabled: boolean
  global: TensionLevel | null
  byZone: Record<number, TensionLevel>
}

export const EMPTY_DEV_OPTIONS: DevOptions = {
  enabled: false,
  global: null,
  byZone: {},
}

export function parseDevOptions(search: string): DevOptions {
  const params = new URLSearchParams(search)
  const tension = parseLevel(params.get('tension'))
  const zone = parseZone(params.get('zone'))

  if (tension === null) {
    return { ...EMPTY_DEV_OPTIONS, enabled: params.get('dev') === '1' }
  }

  if (zone !== null) {
    return {
      enabled: params.get('dev') === '1',
      global: null,
      byZone: { [zone]: tension },
    }
  }

  return {
    enabled: params.get('dev') === '1',
    global: tension,
    byZone: {},
  }
}

export function resolveTension(
  zoneId: number,
  base: TensionLevel,
  options: DevOptions,
): TensionLevel {
  return options.byZone[zoneId] ?? options.global ?? base
}

function parseLevel(value: string | null): TensionLevel | null {
  if (value === null) {
    return null
  }
  const parsed = Number.parseInt(value, 10)
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 3) {
    return null
  }
  return parsed as TensionLevel
}

function parseZone(value: string | null): number | null {
  if (value === null) {
    return null
  }
  const parsed = Number.parseInt(value, 10)
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > EXPECTED_ZONE_COUNT) {
    return null
  }
  return parsed
}

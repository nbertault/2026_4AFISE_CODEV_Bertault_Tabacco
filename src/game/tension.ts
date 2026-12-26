import type { TensionLevel } from '../data/zones'
import {
  CALM_AT_FULL,
  CALM_AT_ZERO,
  DEFAULT_SEED,
  ESCALATION_AT_FULL,
  ESCALATION_AT_ZERO,
  LEAD_MAX,
  TENSION_MAX,
} from './balance'
import { randomFor } from './random'
import { clampStat } from './stats'

export { DEFAULT_SEED, LEAD_MAX, TENSION_MAX }

/**
 * Effet daté sur la simulation.
 *
 * Une intervention terminée écrit son résultat dans le temps de jeu : à partir
 * de son pas, la confiance prend une nouvelle valeur, et chaque zone visée
 * gagne ou perd des crans de tension. Le repli de la simulation tient ainsi
 * compte des actions du joueur sans jamais accumuler d'état : la tension reste
 * une fonction du temps, de la graine et de ces effets seuls.
 */
export interface TensionShift {
  /** Pas de jeu écoulé au moment où l'effet s'applique. */
  readonly tick: number
  /** Confiance en vigueur à partir de ce pas (valeur absolue, jamais un delta). */
  readonly confiance: number
  /** Variation de cran par zone, appliquée au même pas. */
  readonly deltas: Readonly<Record<number, number>>
}

/**
 * Tension des arrondissements.
 *
 * Deux mécaniques, une statistique chacune :
 *
 * - la confiance pilote les probabilités de changement d'état ;
 * - le renseignement pilote l'anticipation, c'est-à-dire le nombre de pas
 *   d'avance avec lequel une zone signale son prochain changement.
 *
 * Les effectifs n'interviennent pas : ce sont des moyens engagés par les
 * actions, pas un facteur de tension. Les fonctions de ce module ne reçoivent
 * d'ailleurs qu'un nombre, jamais les statistiques complètes, pour que cette
 * séparation ne puisse pas être contournée par inadvertance.
 *
 * Les valeurs réglables vivent dans `balance.ts` ; ce module ne fait que les
 * appliquer.
 *
 * Tout est pur et à graine fixe : une partie se rejoue à l'identique.
 */

/** Tension par zone. Une zone absente de la table est considérée au calme. */
export type TensionMap = Readonly<Record<number, TensionLevel | undefined>>

/** Ensemble vide partagé : évite de recréer une valeur à chaque rendu. */
export const NO_WARNINGS: ReadonlySet<number> = new Set<number>()

/** Toutes les zones au calme. */
export function createInitialTension(zoneIds: readonly number[]): TensionMap {
  const tension: Record<number, TensionLevel> = {}
  for (const id of zoneIds) {
    tension[id] = 0
  }
  return tension
}

/**
 * Probabilité qu'une zone monte d'un cran au prochain pas.
 *
 * Ne dépend que de la confiance : l'effectif ne joue pas dans l'équation, et
 * la signature d'un simple nombre le rend impossible à réintroduire.
 */
export function escalateChance(confiance: number): number {
  const ratio = clampStat(confiance) / 100
  return ESCALATION_AT_ZERO + (ESCALATION_AT_FULL - ESCALATION_AT_ZERO) * ratio
}

/** Probabilité qu'une zone descende d'un cran au prochain pas. */
export function deescalateChance(confiance: number): number {
  const ratio = clampStat(confiance) / 100
  return CALM_AT_ZERO + (CALM_AT_FULL - CALM_AT_ZERO) * ratio
}

/**
 * Un pas de simulation : chaque zone peut monter, descendre ou rester.
 *
 * Le tirage dépend du pas et de la zone, pas de l'ordre d'appel, donc le
 * résultat est indépendant du parcours et reproductible.
 */
export function tickTension(
  previous: TensionMap,
  confiance: number,
  zoneIds: readonly number[],
  tick: number,
  seed: number = DEFAULT_SEED,
): TensionMap {
  const up = escalateChance(confiance)
  const down = deescalateChance(confiance)
  const next: Record<number, TensionLevel> = {}

  for (const id of zoneIds) {
    const current = previous[id] ?? 0
    const roll = randomFor(seed, tick, id)
    let value = current

    if (roll < up) {
      value = Math.min(TENSION_MAX, current + 1) as TensionLevel
    } else if (roll > 1 - down) {
      value = Math.max(0, current - 1) as TensionLevel
    }

    next[id] = value
  }

  return next
}

/** Ramène un cran de tension dans les bornes, en arrondissant. */
export function clampTensionLevel(value: number): TensionLevel {
  if (!Number.isFinite(value)) {
    return 0
  }
  return Math.min(TENSION_MAX, Math.max(0, Math.round(value))) as TensionLevel
}

/** Effets triés par pas : la simulation les applique dans l'ordre du temps. */
function normalizeShifts(shifts: readonly TensionShift[]): readonly TensionShift[] {
  return shifts
    .filter((shift) => Number.isFinite(shift.tick))
    .map((shift) => ({
      ...shift,
      tick: Math.max(0, Math.floor(shift.tick)),
    }))
    .sort((a, b) => a.tick - b.tick)
}

/** Applique les variations d'un effet aux zones concernées, bornées 0-3. */
function applyDeltas(
  tension: TensionMap,
  deltas: Readonly<Record<number, number>> | undefined,
  zoneIds: readonly number[],
): TensionMap {
  if (!deltas) {
    return tension
  }
  let changed = false
  const next: Record<number, TensionLevel> = {}

  for (const id of zoneIds) {
    const current = tension[id] ?? 0
    const delta = deltas[id]
    const value =
      delta !== undefined && Number.isFinite(delta) ? clampTensionLevel(current + delta) : current
    if (value !== current) {
      changed = true
    }
    next[id] = value
  }

  return changed ? next : tension
}

/**
 * Repli de la simulation, effets compris.
 *
 * `onStep`, le cas échéant, reçoit la tension de chaque pas écoulé, effets
 * appliqués, dans l'ordre du temps. C'est le seul repli du projet : le score
 * s'y appuie pour que la tension affichée et la note mesurée décrivent toujours
 * le même parcours.
 *
 * La confiance vaut `initialConfiance` tant qu'aucun effet n'est publié ; un
 * effet publié au pas `T` prend le relais à partir du pas `T`, et ses deltas
 * modifient la tension à l'instant `T`, avant le pas suivant.
 */
export function replayTension(
  ticks: number,
  zoneIds: readonly number[],
  initialConfiance: number,
  seed: number = DEFAULT_SEED,
  shifts: readonly TensionShift[] = [],
  onStep?: (tension: TensionMap, elapsed: number) => void,
): TensionMap {
  const steps = Math.max(0, Math.floor(ticks))
  const ordered = normalizeShifts(shifts)
  let current = createInitialTension(zoneIds)
  let confiance = initialConfiance
  let index = 0

  const applyUpTo = (elapsed: number) => {
    while (index < ordered.length && ordered[index].tick <= elapsed) {
      const shift = ordered[index]
      confiance = shift.confiance
      current = applyDeltas(current, shift.deltas, zoneIds)
      index += 1
    }
  }

  applyUpTo(0)

  for (let step = 0; step < steps; step += 1) {
    current = tickTension(current, confiance, zoneIds, step, seed)
    applyUpTo(step + 1)
    onStep?.(current, step + 1)
  }

  return current
}

/**
 * Tension après `ticks` pas, depuis le calme initial.
 *
 * On replie depuis zéro à chaque appel plutôt que d'accumuler un état : le
 * résultat ne dépend que du nombre de pas, des effets publiés et de la graine,
 * ce qui rend un saut d'une heure ou un rendu supplémentaire strictement sans
 * effet. `confiance` est la confiance de départ : les effets publiés en
 * `shifts` prennent le relais à leur pas.
 */
export function tensionAt(
  ticks: number,
  zoneIds: readonly number[],
  confiance: number,
  seed: number = DEFAULT_SEED,
  shifts: readonly TensionShift[] = [],
): TensionMap {
  return replayTension(ticks, zoneIds, confiance, seed, shifts)
}

/**
 * Nombre de pas d'avance avec lequel une zone signale son prochain changement.
 *
 * C'est le seul effet du renseignement : mieux informé, on voit venir plus tôt.
 * À zéro, aucune annonce ; au maximum, dix pas, soit cinq heures de jeu.
 */
export function leadTicks(renseignement: number): number {
  const ratio = clampStat(renseignement) / 100
  return Math.min(LEAD_MAX, Math.round(ratio * LEAD_MAX))
}

/**
 * Premier changement d'état de chaque zone, exprimé en nombre de pas.
 *
 * `null` quand aucun changement n'intervient dans l'horizon. On avance pour
 * toutes les zones à la fois : le coût est linéaire en horizon, et non
 * quadratique zone par zone.
 */
export function nextChanges(
  tension: TensionMap,
  confiance: number,
  zoneIds: readonly number[],
  fromTick: number,
  horizon: number = LEAD_MAX,
  seed: number = DEFAULT_SEED,
): Record<number, number | null> {
  const result: Record<number, number | null> = {}
  const pending = new Set<number>()

  for (const id of zoneIds) {
    result[id] = null
    pending.add(id)
  }

  const steps = Math.max(0, Math.floor(horizon))
  let current = tension

  for (let step = 1; step <= steps && pending.size > 0; step += 1) {
    current = tickTension(current, confiance, zoneIds, fromTick + step - 1, seed)
    for (const id of pending) {
      if ((current[id] ?? 0) !== (tension[id] ?? 0)) {
        result[id] = step
        pending.delete(id)
      }
    }
  }

  return result
}

/** Zones dont le prochain changement est assez proche pour être annoncé. */
export function warnedZones(
  offsets: Record<number, number | null>,
  renseignement: number,
): ReadonlySet<number> {
  const lead = leadTicks(renseignement)
  if (lead <= 0) {
    return NO_WARNINGS
  }

  const warned = new Set<number>()
  for (const [key, offset] of Object.entries(offsets)) {
    if (offset !== null && offset <= lead) {
      warned.add(Number(key))
    }
  }
  return warned
}

/**
 * Nombre d'annonces reçues sur la période, une par entrée d'une zone dans
 * l'état « annoncée ».
 *
 * Une zone qui commence à clignoter compte pour une annonce ; tant qu'elle
 * reste annoncée, elle n'en compte plus qu'une. C'est le dénominateur de la
 * réactivité du score : le joueur est attendu à chaque annonce, et la note
 * mesure la part d'annonces auxquelles il a répondu.
 *
 * Le repli suit exactement la simulation affichée : mêmes pas, mêmes effets
 * (`shifts`), même graine, même confiance de départ. Une annonce vécue pendant
 * la partie est donc comptée une fois, et les effets d'une intervention
 * calment bien les annonces suivantes.
 *
 * **Invariant** : cette boucle rejoue la même trajectoire que `replayTension`
 * (celle que lisent le score et la carte). Les deux marchent côté à côté —
 * `tickTension` est pur, donc les numéros concordent — mais la logique de
 * repli est dupliquée ici : toute modification de `replayTension` (ordre des
 * effets, bornes, pas) doit être répercutée, sinon le dénominateur de
 * réactivité divergence de la tension affichée.
 *
 * À renseignement nul, rien n'est annoncé : le compte vaut zéro.
 */
export function countAnnouncements(
  zoneIds: readonly number[],
  ticks: number,
  initialConfiance: number,
  seed: number = DEFAULT_SEED,
  shifts: readonly TensionShift[] = [],
  renseignement: number,
): number {
  if (leadTicks(renseignement) <= 0) {
    return 0
  }

  const steps = Math.max(0, Math.floor(ticks))
  const ordered = normalizeShifts(shifts)
  let current = createInitialTension(zoneIds)
  let confiance = initialConfiance
  let index = 0

  const applyUpTo = (elapsed: number) => {
    while (index < ordered.length && ordered[index].tick <= elapsed) {
      const shift = ordered[index]
      confiance = shift.confiance
      current = applyDeltas(current, shift.deltas, zoneIds)
      index += 1
    }
  }

  const warnedAt = (elapsed: number): ReadonlySet<number> =>
    warnedZones(nextChanges(current, confiance, zoneIds, elapsed, LEAD_MAX, seed), renseignement)

  applyUpTo(0)
  // L'état annoncé au pas zéro sert de référence : il n'est pas compté, sinon
  // chaque partie débuterait avec autant d'annonces que de zones déjà en vue.
  let warned: ReadonlySet<number> = warnedAt(0)
  let announcements = 0

  for (let elapsed = 1; elapsed <= steps; elapsed += 1) {
    current = tickTension(current, confiance, zoneIds, elapsed - 1, seed)
    applyUpTo(elapsed)
    const next = warnedAt(elapsed)
    for (const id of next) {
      if (!warned.has(id)) {
        announcements += 1
      }
    }
    warned = next
  }

  return announcements
}

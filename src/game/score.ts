/**
 * Score de la partie.
 *
 * Deux composantes, une note :
 *
 * - le **calme** se mesure pas après pas, sur la tension des zones ;
 * - la **réactivité** mesure la réponse aux annonces : elle se calcule sur le
 *   journal des interventions terminées (`InterventionRecord`, voir `effects.ts`)
 *   et le nombre d'annonces reçues. Tant qu'aucune intervention n'est achevée, la
 *   note est celle du calme et la composante vaut `null`, jamais zéro — un zéro
 *   laisserait croire à une contre-performance.
 *
 * Rien n'est accumulé en dehors des fonctions : le score se recalcule depuis le
 * début de la partie, comme la tension. Une même graine redonne donc exactement
 * le même score, et un test peut le vérifier.
 *
 * Le repli de simulation passe par `tickTension` : la règle de transition vit
 * dans `tension.ts` et n'est pas réécrite ici. Seules les valeurs réglables
 * viennent de `balance.ts`.
 */

import type { TensionLevel } from '../data/zones'
import {
  DEFEAT_CRITICAL_ZONES,
  DEFAULT_SEED,
  SCORE_CALM_WEIGHT,
  SCORE_POINTS_PER_LEVEL,
  SCORE_REACTIVITY_WEIGHT,
} from './balance'
import { clampStat, statLevel, type StatLevel } from './stats'
import { replayTension, type TensionMap, type TensionShift } from './tension'

/** Cran de tension qui compte comme critique. */
export const CRITICAL_LEVEL: TensionLevel = 3

/**
 * Une intervention du joueur sur une zone.
 *
 * `announced` dit si la zone clignotait au moment de l'action : c'est ce qui
 * distingue une réponse à une annonce d'un geste à l'aveugle. C'est la vue
 * légère d'un `InterventionRecord` : le journal de partie n'en produit que des
 * enregistrés complets, que `reactivityNote` lit structurellement.
 */
export interface Intervention {
  readonly tick: number
  readonly zoneId: number
  readonly announced: boolean
}

/** Résultat d'un repli de simulation, du premier pas jusqu'au dernier demandé. */
export interface Timeline {
  /** Tension au dernier pas simulé. */
  readonly tension: TensionMap
  /** Somme des points de calme sur tous les pas. */
  readonly score: number
  /** Zones critiques au dernier pas. */
  readonly critical: number
  /** Plus grand nombre de zones critiques atteint simultanément. */
  readonly peakCritical: number
  /** Premier pas (à partir de 1) où le seuil de défaite est atteint. */
  readonly defeatTick: number | null
}

/** Fin de partie : le temps est écoulé, la ville a débordé, ou rien encore. */
export type Outcome = 'en-cours' | 'horizon' | 'debordement'

export interface ScoreBreakdown {
  /** Somme des points de calme sur les pas écoulés. */
  readonly score: number
  /** Pas écoulés, plafonnés à l'horizon et au pas de la défaite. */
  readonly ticks: number
  /** Horizon de la partie, en pas : sert de dénominateur. */
  readonly horizon: number
  /** Score maximal atteignable sur l'horizon, toutes zones calmes. */
  readonly maxScore: number
  /** Composante calme, 0-100. */
  readonly calme: number
  /** Composante réactivité, 0-100, ou `null` si rien ne permet de la mesurer. */
  readonly reactivite: number | null
  /** Note finale, 0-100. */
  readonly note: number
  /** Zones critiques à l'instant du calcul. */
  readonly critical: number
  /** Pic de zones critiques sur la partie. */
  readonly peakCritical: number
  /** Pas de la défaite, ou `null` si la ville n'a pas débordé. */
  readonly defeatTick: number | null
  /** État de la partie. */
  readonly outcome: Outcome
}

export interface ScoreOptions {
  readonly horizon: number
  readonly interventions?: readonly Intervention[]
  readonly announcements?: number
  readonly seed?: number
  readonly defeatThreshold?: number
  /** Effets des interventions terminées, à replayer avec la simulation. */
  readonly shifts?: readonly TensionShift[]
}

/** Points d'une zone pour un cran de tension donné. */
export function pointsForLevel(level: TensionLevel): number {
  return SCORE_POINTS_PER_LEVEL[level]
}

/** Points d'un pas complet : somme des zones. */
export function tickPoints(tension: TensionMap, zoneIds: readonly number[]): number {
  let total = 0
  for (const id of zoneIds) {
    total += pointsForLevel(tension[id] ?? 0)
  }
  return total
}

/** Nombre de zones au niveau critique. */
export function criticalCount(tension: TensionMap, zoneIds: readonly number[]): number {
  let count = 0
  for (const id of zoneIds) {
    if ((tension[id] ?? 0) === CRITICAL_LEVEL) {
      count += 1
    }
  }
  return count
}

/**
 * Repli de la simulation jusqu'au pas demandé, effets des interventions compris.
 *
 * Un seul parcours rend le score, la tension courante et le premier
 * débordement : trois lectures d'une même trajectoire, donc jamais de
 * divergence entre ce qui est affiché et ce qui est noté. Au pas zéro, aucune
 * zone n'a encore bougé : le score vaut zéro et la ville est au calme.
 *
 * Le repli passe par `replayTension`, l'unique moteur de simulation du projet :
 * la tension affichée et la note mesurée décrivent toujours le même parcours,
 * variations de tension et de confiance des interventions incluses.
 */
export function timeline(
  ticks: number,
  zoneIds: readonly number[],
  confiance: number,
  seed: number = DEFAULT_SEED,
  defeatThreshold: number = DEFEAT_CRITICAL_ZONES,
  shifts: readonly TensionShift[] = [],
): Timeline {
  const threshold = Math.max(1, Math.floor(defeatThreshold))
  let score = 0
  let critical = 0
  let peakCritical = 0
  let defeatTick: number | null = null

  const tension = replayTension(ticks, zoneIds, confiance, seed, shifts, (current, elapsed) => {
    score += tickPoints(current, zoneIds)

    critical = criticalCount(current, zoneIds)
    if (critical > peakCritical) {
      peakCritical = critical
    }
    if (defeatTick === null && critical >= threshold) {
      defeatTick = elapsed
    }
  })

  return { tension, score, critical, peakCritical, defeatTick }
}

/** Score cumulé sur les premiers pas de la partie. */
export function cumulativeScore(
  ticks: number,
  zoneIds: readonly number[],
  confiance: number,
  seed: number = DEFAULT_SEED,
): number {
  return timeline(ticks, zoneIds, confiance, seed).score
}

/**
 * Composante calme, ramenée sur 0-100.
 *
 * 50 est la neutralité : toutes les zones en vigilance depuis le début donnent
 * 50. Le maximum (toutes zones calmes tout le temps) donne 100, le minimum
 * (toutes critiques) donne 0.
 *
 * On divise par les pas écoulés et non par l'horizon : la note se lit à tout
 * instant comme la moyenne du calme depuis le début, donc elle bouge dès qu'une
 * ville se dégrade. Diviser par l'horizon donnerait une note presque immobile
 * en cours de partie (encore 50 au bout d'un jour de jeu) ; à la fin de
 * l'horizon, les deux lectures coïncident. Le débordement ne passe pas par ici :
 * il annule la note (voir `finalNote`).
 */
export function calmNote(score: number, zoneCount: number, steps: number): number {
  const max = zoneCount * Math.max(0, steps)
  if (max <= 0) {
    return 50
  }
  return clampStat(50 + (50 * score) / max)
}

/**
 * Composante réactivité, 0-100, ou `null` si elle n'est pas mesurable.
 *
 * Une réponse à une annonce compte pour une réponse ; une intervention à
 * l'aveugle ne compte pas, mais ne pénalise pas. Sans annonce ni intervention,
 * la composante est `null` : c'est l'état normal tant que les actions du joueur
 * ne sont pas livrées.
 */
export function reactivityNote(
  interventions: readonly Intervention[],
  announcements: number,
): number | null {
  const expected = Math.max(0, Math.floor(announcements))
  if (interventions.length === 0 || expected === 0) {
    return null
  }

  const answered = interventions.filter((intervention) => intervention.announced).length
  return clampStat((100 * answered) / expected)
}

/**
 * Note finale : calme seul tant que la réactivité n'est pas mesurée, moyenne
 * pondérée ensuite.
 *
 * Un débordement annule la note. Sans cette règle, mesurée sur la graine de
 * départ, une défaite au bout d'un jour de jeu valait 50/100 — palier « solide »
 * — pour une ville à moitié critique : le verdict récompensait la perte. Une
 * ville hors de contrôle est un échec, quel que soit le calme moyen qui l'a
 * précédée.
 */
export function finalNote(
  calme: number,
  reactivite: number | null,
  overflow = false,
): number {
  if (overflow) {
    return 0
  }
  if (reactivite === null) {
    return clampStat(calme)
  }
  return clampStat(calme * SCORE_CALM_WEIGHT + reactivite * SCORE_REACTIVITY_WEIGHT)
}

/** État de la partie à un instant donné. */
export function gameOutcome(ticks: number, horizon: number, defeatTick: number | null): Outcome {
  if (defeatTick !== null && defeatTick <= ticks) {
    return 'debordement'
  }
  if (horizon > 0 && ticks >= horizon) {
    return 'horizon'
  }
  return 'en-cours'
}

/** Tout le score en une fois, prêt à afficher. */
export function scoreBreakdown(
  ticks: number,
  zoneIds: readonly number[],
  confiance: number,
  options: ScoreOptions,
): ScoreBreakdown {
  const seed = options.seed ?? DEFAULT_SEED
  const horizon = Math.max(0, Math.floor(options.horizon))
  const rawSteps = Math.max(0, Math.floor(ticks))
  const shifts = options.shifts ?? []
  // La partie s'arrête à l'horizon : au-delà, le score ne bouge plus, même si
  // l'horloge a glissé d'un pas avant d'être mise en pause.
  const requested = horizon > 0 ? Math.min(rawSteps, horizon) : rawSteps
  // Les pas qui suivent un débordement n'ont pas été joués : une partie perdue
  // au pas 35 ne continue pas de se dégrader jusqu'à l'horizon.
  const first = timeline(requested, zoneIds, confiance, seed, options.defeatThreshold, shifts)
  const run =
    first.defeatTick !== null && first.defeatTick < requested
      ? timeline(first.defeatTick, zoneIds, confiance, seed, options.defeatThreshold, shifts)
      : first
  const steps = run.defeatTick ?? requested
  const outcome = gameOutcome(steps, horizon, run.defeatTick)
  const calme = calmNote(run.score, zoneIds.length, steps)
  const reactivite = reactivityNote(options.interventions ?? [], options.announcements ?? 0)

  return {
    score: run.score,
    ticks: steps,
    horizon,
    maxScore: zoneIds.length * horizon,
    calme,
    reactivite,
    note: finalNote(calme, reactivite, outcome === 'debordement'),
    critical: run.critical,
    peakCritical: run.peakCritical,
    defeatTick: run.defeatTick,
    outcome,
  }
}

/** Palier de la note : les mêmes mots que les jauges de statistiques. */
export function noteLevel(note: number): StatLevel {
  return statLevel(note)
}

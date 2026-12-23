/**
 * Réglages d'équilibrage.
 *
 * Ce fichier est le seul endroit où modifier les valeurs de jeu : départ,
 * bornes, probabilités et rythme. Les modules de `src/game/` lisent ces
 * constantes, les tests en dérivent leurs bornes — aucun nombre magique ne doit
 * subsister ailleurs.
 *
 * Le modifier ne demande pas de rouvrir un milestone : c'est un réglage, pas
 * une règle. Si un test casse après une modification, c'est que la valeur sort
 * des invariants décrits ici, pas que la mécanique est fausse.
 */

/* ---------- Statistiques ---------- */

/** Borne basse commune aux trois jauges. */
export const STAT_MIN = 0

/** Borne haute commune aux trois jauges. */
export const STAT_MAX = 100

/**
 * Valeurs de départ.
 *
 * - `effectifs` : la réserve que les actions engageront, sans effet sur la
 *   tension ;
 * - `confiance` : pilote les probabilités de changement d'état ;
 * - `renseignement` : pilote l'avance de l'annonce.
 */
export const INITIAL_STAT_VALUES = {
  effectifs: 100,
  confiance: 50,
  renseignement: 25,
} as const

/* ---------- Tension ---------- */

/** Cran maximum d'une zone : 0 calme, 1 vigilance, 2 tension, 3 critique. */
export const TENSION_MAX = 3

/**
 * Probabilités de changement d'état par pas, interpolées sur la confiance.
 *
 * Ordre à conserver : `ESCALATION_AT_ZERO > ESCALATION_AT_FULL` et
 * `CALM_AT_ZERO < CALM_AT_FULL`. Sinon une confiance haute ferait monter la
 * tension, ce qui inverse le modèle.
 */
export const ESCALATION_AT_ZERO = 0.18
export const ESCALATION_AT_FULL = 0.06
export const CALM_AT_ZERO = 0.04
export const CALM_AT_FULL = 0.12

/** Avance maximale du signalement, en pas. Zéro désactive l'annonce. */
export const LEAD_MAX = 10

/** Graine de la simulation : la changer rejoue une autre partie. */
export const DEFAULT_SEED = 20_261_208

/* ---------- Score ---------- */

/**
 * Points accordés par pas, selon le cran de tension d'une zone.
 *
 * Ordre imposé : strictement décroissant. Une table qui ne décroît plus
 * récompenserait la tension, ce que la note finale signalerait comme un
 * défaut de modèle plutôt que comme un réglage.
 */
export const SCORE_POINTS_PER_LEVEL = [1, 0, -1, -2] as const

/**
 * Poids des deux composantes de la note finale.
 *
 * La réactivité n'est mesurable que lorsque les actions du joueur existeront :
 * tant qu'aucune intervention n'est enregistrée, la note est celle du calme et
 * ces poids ne s'appliquent pas.
 */
export const SCORE_CALM_WEIGHT = 0.7
export const SCORE_REACTIVITY_WEIGHT = 0.3

/* ---------- Temps ---------- */

/** Minutes de jeu ajoutées à chaque pas. */
export const MINUTES_PER_TICK = 30

/** Durée réelle d'un pas, en millisecondes. */
export const TICK_INTERVAL_MS = 5_000

/**
 * Multiplicateur de la durée réelle d'un pas, selon le rythme choisi par le
 * joueur. Le temps de jeu par pas ne change pas : seul l'espacement réel entre
 * deux pas varie. `lent` donne 8 s, `normal` 5 s, `rapide` 3 s.
 */
export const CLOCK_SPEED_FACTORS = {
  lent: 1.6,
  normal: 1,
  rapide: 0.6,
} as const

/** Rythme appliqué quand aucune préférence n'est fournie. */
export type ClockRhythm = keyof typeof CLOCK_SPEED_FACTORS

/** Durée réelle d'un pas pour un rythme donné, en millisecondes. */
export function tickIntervalMs(rhythm: ClockRhythm): number {
  return TICK_INTERVAL_MS * CLOCK_SPEED_FACTORS[rhythm]
}

/** Début de partie : jour 1 à 08:00. */
export const START_DAY = 1
export const START_MINUTES = 8 * 60

/**
 * Horizon de la partie, en pas de simulation.
 *
 * Un mois de jeu : 30 jours de 24 h, à raison d'un pas de 30 minutes, soit
 * 1 440 pas. À vitesse normale, cela fait deux heures de jeu réelles. C'est un
 * réglage : raccourcir l'horizon raccourcit la partie et resserre la note, sans
 * toucher au modèle de score.
 */
export const GAME_HORIZON_TICKS = 1440

/**
 * Nombre de zones critiques simultanées qui fait perdre la partie avant
 * l'horizon.
 *
 * Mesuré sur la graine de départ, sans action du joueur : le seuil est atteint
 * au pas 35, soit le jour 2 à 01:30. C'est tôt parce que la tension dérive vers
 * le haut à confiance 50 (12 % de montée contre 8 % de descente par pas) : sur
 * un mois, les vingt zones finissent au niveau critique. Le seuil est donc
 * volontairement gardé à 8 plutôt que relevé pour masquer la dérive — c'est
 * elle que les actions du joueur corrigeront, pas le barème.
 */
export const DEFEAT_CRITICAL_ZONES = 8

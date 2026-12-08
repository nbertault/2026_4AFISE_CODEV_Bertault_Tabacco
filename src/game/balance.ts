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

/* ---------- Temps ---------- */

/** Minutes de jeu ajoutées à chaque pas. */
export const MINUTES_PER_TICK = 30

/** Durée réelle d'un pas, en millisecondes. */
export const TICK_INTERVAL_MS = 5_000

/** Début de partie : jour 1 à 08:00. */
export const START_DAY = 1
export const START_MINUTES = 8 * 60

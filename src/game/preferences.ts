/**
 * Préférences du joueur.
 *
 * Modèle pur : aucune lecture de `window`, aucun accès au DOM, donc testable
 * sans navigateur. Le hook `useSettings` s'occupe du stockage ; ce fichier
 * décide seulement ce qu'est une préférence valide.
 *
 * Ces réglages portent sur l'usage (affichage, rythme) et n'exposent **aucune
 * statistique** : `effectifs`, `confiance` et `renseignement` restent hors de
 * portée du panneau. Une préférence ne doit jamais empêcher le jeu de démarrer :
 * toute valeur absente, inconnue ou corrompue retombe sur son défaut.
 */

/** Clé de stockage local. Changer le format impose une nouvelle clé. */
export const PREFERENCES_STORAGE_KEY = 'tabacco.preferences.v1'

/** Version du format écrit dans `localStorage`. */
export const PREFERENCES_VERSION = 1

export const CLOCK_SPEEDS = ['lent', 'normal', 'rapide'] as const
export type ClockSpeed = (typeof CLOCK_SPEEDS)[number]

export const TEXT_SIZES = ['normal', 'grand'] as const
export type TextSize = (typeof TEXT_SIZES)[number]

export const THEMES = ['clair', 'sombre', 'auto'] as const
export type ThemeMode = (typeof THEMES)[number]

export const STATS_DISPLAYS = ['complet', 'barre', 'chiffre'] as const
export type StatsDisplay = (typeof STATS_DISPLAYS)[number]

export interface Preferences {
  /** Neutralise animations et transitions, y compris le clignotement de la carte. */
  reduceMotion: boolean
  /** Rythme de l'horloge. Le temps de jeu par pas ne change pas. */
  clockSpeed: ClockSpeed
  /** Taille de la police racine. */
  textSize: TextSize
  /** Palette renforcée, pour la lisibilité. */
  highContrast: boolean
  /** `auto` suit `prefers-color-scheme`, sans écouteur JavaScript. */
  theme: ThemeMode
  /** L'horloge attend le premier clic après un chargement. */
  startPaused: boolean
  /** Étiquettes permanentes des arrondissements sur la carte. */
  mapLabels: boolean
  /** Forme des jauges de statistiques. */
  statsDisplay: StatsDisplay
}

export const DEFAULT_PREFERENCES: Preferences = {
  reduceMotion: false,
  clockSpeed: 'normal',
  textSize: 'normal',
  highContrast: false,
  theme: 'auto',
  startPaused: false,
  mapLabels: true,
  statsDisplay: 'complet',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function pickBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function pickOption<T extends string>(value: unknown, options: readonly T[], fallback: T): T {
  if (typeof value !== 'string') {
    return fallback
  }
  return (options as readonly string[]).includes(value) ? (value as T) : fallback
}

/**
 * Ramène une valeur quelconque à des préférences valides.
 *
 * Chaque clé est validée séparément : une valeur douteuse ne jette pas le reste
 * du panneau. Les clés inconnues sont ignorées, sans être recopiées.
 */
export function normalizePreferences(raw: unknown): Preferences {
  const source = isRecord(raw) ? raw : {}
  return {
    reduceMotion: pickBoolean(source.reduceMotion, DEFAULT_PREFERENCES.reduceMotion),
    clockSpeed: pickOption(source.clockSpeed, CLOCK_SPEEDS, DEFAULT_PREFERENCES.clockSpeed),
    textSize: pickOption(source.textSize, TEXT_SIZES, DEFAULT_PREFERENCES.textSize),
    highContrast: pickBoolean(source.highContrast, DEFAULT_PREFERENCES.highContrast),
    theme: pickOption(source.theme, THEMES, DEFAULT_PREFERENCES.theme),
    startPaused: pickBoolean(source.startPaused, DEFAULT_PREFERENCES.startPaused),
    mapLabels: pickBoolean(source.mapLabels, DEFAULT_PREFERENCES.mapLabels),
    statsDisplay: pickOption(
      source.statsDisplay,
      STATS_DISPLAYS,
      DEFAULT_PREFERENCES.statsDisplay,
    ),
  }
}

/** Sérialise pour le stockage. La version permet de détecter un ancien format. */
export function serializePreferences(preferences: Preferences): string {
  return JSON.stringify({ version: PREFERENCES_VERSION, preferences })
}

/**
 * Lit une valeur stockée.
 *
 * Absente, tronquée, écrite dans une autre version ou corrompue : défauts.
 * Aucun message, aucun bruit dans la console.
 */
export function parsePreferences(serialized: string | null | undefined): Preferences {
  if (!serialized) {
    return { ...DEFAULT_PREFERENCES }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(serialized)
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }

  if (!isRecord(parsed) || parsed.version !== PREFERENCES_VERSION) {
    return { ...DEFAULT_PREFERENCES }
  }

  return normalizePreferences(parsed.preferences)
}

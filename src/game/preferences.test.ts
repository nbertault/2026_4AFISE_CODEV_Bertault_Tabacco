import { describe, expect, it } from 'vitest'
import {
  CLOCK_SPEEDS,
  DEFAULT_PREFERENCES,
  PREFERENCES_VERSION,
  STATS_DISPLAYS,
  TEXT_SIZES,
  THEMES,
  normalizePreferences,
  parsePreferences,
  serializePreferences,
} from './preferences'

/**
 * Le modèle de préférences est pur : ces tests n'ont besoin ni de `window`, ni
 * de DOM, ni de `localStorage`.
 */
describe('préférences', () => {
  it('retombe sur les défauts quand rien n’est stocké', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences(undefined)).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences('')).toEqual(DEFAULT_PREFERENCES)
  })

  it('retombe sur les défauts quand le JSON est corrompu', () => {
    expect(parsePreferences('{')).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences('null')).toEqual(DEFAULT_PREFERENCES)
    expect(parsePreferences('[1, 2, 3]')).toEqual(DEFAULT_PREFERENCES)
  })

  it('ignore un stockage écrit dans une autre version', () => {
    const stored = JSON.stringify({
      version: PREFERENCES_VERSION + 1,
      preferences: { textSize: 'grand' },
    })
    expect(parsePreferences(stored)).toEqual(DEFAULT_PREFERENCES)
  })

  it('relit ce qu’elle a écrit', () => {
    const preferences = {
      ...DEFAULT_PREFERENCES,
      reduceMotion: true,
      clockSpeed: 'rapide' as const,
      theme: 'sombre' as const,
      statsDisplay: 'chiffre' as const,
    }
    expect(parsePreferences(serializePreferences(preferences))).toEqual(preferences)
  })

  it('valide chaque clé séparément', () => {
    const parsed = parsePreferences(
      JSON.stringify({
        version: PREFERENCES_VERSION,
        preferences: {
          textSize: 'grand',
          clockSpeed: 'turbo',
          theme: 42,
          statsDisplay: 'complet',
          mapLabels: 'oui',
        },
      }),
    )

    expect(parsed.textSize).toBe('grand')
    expect(parsed.statsDisplay).toBe('complet')
    expect(parsed.clockSpeed).toBe(DEFAULT_PREFERENCES.clockSpeed)
    expect(parsed.theme).toBe(DEFAULT_PREFERENCES.theme)
    expect(parsed.mapLabels).toBe(DEFAULT_PREFERENCES.mapLabels)
  })

  it('ne recopie pas les clés inconnues', () => {
    const parsed = normalizePreferences({ effectifs: 12, confiance: 90, textSize: 'grand' })
    expect(parsed).toEqual({ ...DEFAULT_PREFERENCES, textSize: 'grand' })
    expect(Object.keys(parsed).sort()).toEqual(Object.keys(DEFAULT_PREFERENCES).sort())
  })

  it('accepte les valeurs énumérées déclarées, et elles seules', () => {
    for (const value of CLOCK_SPEEDS) {
      expect(normalizePreferences({ clockSpeed: value }).clockSpeed).toBe(value)
    }
    for (const value of TEXT_SIZES) {
      expect(normalizePreferences({ textSize: value }).textSize).toBe(value)
    }
    for (const value of THEMES) {
      expect(normalizePreferences({ theme: value }).theme).toBe(value)
    }
    for (const value of STATS_DISPLAYS) {
      expect(normalizePreferences({ statsDisplay: value }).statsDisplay).toBe(value)
    }
  })

  it('garde les défauts par défaut', () => {
    expect(normalizePreferences(DEFAULT_PREFERENCES)).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences({ textSize: 'grand' }).clockSpeed).toBe('normal')
  })
})

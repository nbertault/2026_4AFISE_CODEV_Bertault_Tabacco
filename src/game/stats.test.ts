import { describe, expect, it } from 'vitest'
import { INITIAL_STAT_VALUES } from './balance'
import {
  INITIAL_STATS,
  STAT_IDS,
  STAT_LABELS,
  STAT_MAX,
  STAT_MIN,
  STAT_NOTES,
  clampStat,
  normalizeStats,
  statLevel,
  statLevelLabel,
  statRatio,
  type PlayerStats,
} from './stats'

function stats(effectifs: number, confiance: number, renseignement: number): PlayerStats {
  return { effectifs, confiance, renseignement }
}

describe('statistiques du joueur', () => {
  it('recopie les valeurs de départ des réglages', () => {
    expect(INITIAL_STATS).toEqual({ ...INITIAL_STAT_VALUES })
    expect(Object.isFrozen(INITIAL_STATS)).toBe(true)
  })

  it('borne une valeur hors intervalle', () => {
    expect(clampStat(-10)).toBe(STAT_MIN)
    expect(clampStat(150)).toBe(STAT_MAX)
    expect(clampStat(0)).toBe(0)
    expect(clampStat(100)).toBe(100)
  })

  it('arrondit à l’entier', () => {
    expect(clampStat(33.4)).toBe(33)
    expect(clampStat(33.6)).toBe(34)
  })

  it('traite les valeurs non finies', () => {
    expect(clampStat(Number.NaN)).toBe(STAT_MIN)
    expect(clampStat(Number.POSITIVE_INFINITY)).toBe(STAT_MAX)
    expect(clampStat(Number.NEGATIVE_INFINITY)).toBe(STAT_MIN)
  })

  it('normalise les trois champs sans muter l’entrée', () => {
    const input = stats(-5, 140, 33.7)
    const output = normalizeStats(input)
    expect(output).toEqual(stats(0, 100, 34))
    expect(input).toEqual(stats(-5, 140, 33.7))
  })

  it('normalise deux fois de suite au même résultat', () => {
    const once = normalizeStats(stats(-5, 140, 33.7))
    expect(normalizeStats(once)).toEqual(once)
  })

  it('change de palier aux seuils', () => {
    expect(statLevel(0)).toBe('faible')
    expect(statLevel(24)).toBe('faible')
    expect(statLevel(25)).toBe('moyen')
    expect(statLevel(49)).toBe('moyen')
    expect(statLevel(50)).toBe('solide')
    expect(statLevel(74)).toBe('solide')
    expect(statLevel(75)).toBe('excellent')
    expect(statLevel(100)).toBe('excellent')
  })

  it('borne le palier sur les valeurs extrêmes', () => {
    expect(statLevel(-40)).toBe('faible')
    expect(statLevel(400)).toBe('excellent')
  })

  it('donne un libellé lisible pour chaque palier', () => {
    expect(statLevelLabel(10)).toBe('Faible')
    expect(statLevelLabel(30)).toBe('Moyen')
    expect(statLevelLabel(60)).toBe('Solide')
    expect(statLevelLabel(90)).toBe('Excellent')
  })

  it('calcule une proportion entre 0 et 1', () => {
    expect(statRatio(0)).toBe(0)
    expect(statRatio(50)).toBe(0.5)
    expect(statRatio(100)).toBe(1)
    expect(statRatio(150)).toBe(1)
    expect(statRatio(-10)).toBe(0)
  })

  it('donne un libellé et une note à chaque statistique', () => {
    for (const id of STAT_IDS) {
      expect(STAT_LABELS[id]).not.toBe('')
      expect(STAT_NOTES[id]).not.toBe('')
    }
  })

  it('décrit exactement les trois statistiques du modèle', () => {
    expect(STAT_IDS).toEqual(['effectifs', 'confiance', 'renseignement'])
  })
})

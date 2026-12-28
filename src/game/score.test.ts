import { describe, expect, it } from 'vitest'
import type { TensionLevel } from '../data/zones'
import {
  DEFAULT_SEED,
  DEFEAT_CRITICAL_ZONES,
  GAME_HORIZON_TICKS,
  SCORE_CALM_WEIGHT,
  SCORE_POINTS_PER_LEVEL,
  SCORE_REACTIVITY_WEIGHT,
} from './balance'
import { TICKS_PER_DAY } from './clock'
import {
  calmNote,
  criticalCount,
  cumulativeScore,
  finalNote,
  gameOutcome,
  noteLevel,
  pointsForLevel,
  reactivityNote,
  scoreBreakdown,
  tickPoints,
  timeline,
  type Intervention,
} from './score'
import { tickTension, tensionAt, type TensionMap, type TensionShift } from './tension'

const ZONES = [1, 2, 3, 4] as const
const PARIS = Array.from({ length: 20 }, (_, index) => index + 1)
const HORIZON = 48
const SEED = 42

function flat(level: TensionLevel): TensionMap {
  return Object.fromEntries(ZONES.map((id) => [id, level])) as TensionMap
}

describe('points par pas', () => {
  it('décroît avec la tension et reste strictement décroissant', () => {
    expect(pointsForLevel(0)).toBe(1)
    expect(pointsForLevel(1)).toBe(0)
    expect(pointsForLevel(2)).toBe(-1)
    expect(pointsForLevel(3)).toBe(-2)

    for (let level = 1; level < SCORE_POINTS_PER_LEVEL.length; level += 1) {
      expect(SCORE_POINTS_PER_LEVEL[level]).toBeLessThan(SCORE_POINTS_PER_LEVEL[level - 1])
    }
  })

  it('additionne les zones d’un pas', () => {
    expect(tickPoints(flat(0), ZONES)).toBe(4)
    expect(tickPoints(flat(2), ZONES)).toBe(-4)
    expect(tickPoints({}, ZONES)).toBe(4)
  })

  it('compte les zones critiques', () => {
    expect(criticalCount(flat(3), ZONES)).toBe(4)
    expect(criticalCount(flat(2), ZONES)).toBe(0)
    expect(criticalCount({ 1: 3 }, ZONES)).toBe(1)
  })
})

describe('repli de simulation', () => {
  it('part du calme et du score nul', () => {
    const run = timeline(0, ZONES, 50, SEED)
    expect(run.score).toBe(0)
    expect(run.critical).toBe(0)
    expect(run.peakCritical).toBe(0)
    expect(run.defeatTick).toBeNull()
    expect(run.tension).toEqual(flat(0))
  })

  it('suit la tension pas après pas', () => {
    let expected = 0
    let current = flat(0)
    for (let step = 1; step <= 20; step += 1) {
      current = tickTension(current, 50, ZONES, step - 1, SEED)
      expected += tickPoints(current, ZONES)
    }
    const run = timeline(20, ZONES, 50, SEED)
    expect(run.score).toBe(expected)
    expect(run.tension).toEqual(current)
  })

  it('redonne le même résultat pour la même graine', () => {
    expect(timeline(30, ZONES, 50, 1234)).toEqual(timeline(30, ZONES, 50, 1234))
  })

  it('change avec la graine', () => {
    expect(timeline(60, ZONES, 50, 1234)).not.toEqual(timeline(60, ZONES, 50, 9999))
  })

  it('repère le premier débordement et le pic de zones critiques', () => {
    const run = timeline(60, ZONES, 50, SEED, 2)
    expect(run.peakCritical).toBeGreaterThanOrEqual(2)
    expect(run.defeatTick).not.toBeNull()
    expect(run.defeatTick).toBeGreaterThan(0)
  })

  it('n’annonce aucun débordement sous un seuil inatteignable', () => {
    expect(timeline(60, ZONES, 50, SEED, 99).defeatTick).toBeNull()
  })
})

describe('score cumulé', () => {
  it('reprend le score du repli', () => {
    expect(cumulativeScore(20, ZONES, 50, SEED)).toBe(timeline(20, ZONES, 50, SEED).score)
  })
})

describe('composante calme', () => {
  it('donne 50 quand toutes les zones restent en vigilance', () => {
    expect(calmNote(0, 20, HORIZON)).toBe(50)
  })

  it('donne 100 sur un horizon parfaitement calme', () => {
    expect(calmNote(20 * HORIZON, 20, HORIZON)).toBe(100)
  })

  it('donne 0 quand la moitié du score possible est perdue', () => {
    expect(calmNote(-20 * HORIZON, 20, HORIZON)).toBe(0)
  })

  it('borne la note entre 0 et 100', () => {
    expect(calmNote(10 * 20 * HORIZON, 20, HORIZON)).toBe(100)
    expect(calmNote(-10 * 20 * HORIZON, 20, HORIZON)).toBe(0)
  })

  it('reste neutre sans horizon', () => {
    expect(calmNote(0, 20, 0)).toBe(50)
  })
})

describe('composante réactivité', () => {
  const announced = (tick: number): Intervention => ({ tick, zoneId: 1, announced: true })
  const blind = (tick: number): Intervention => ({ tick, zoneId: 1, announced: false })

  it('n’est pas mesurable sans intervention', () => {
    expect(reactivityNote([], 12)).toBeNull()
  })

  it('n’est pas mesurable sans annonce', () => {
    expect(reactivityNote([announced(1)], 0)).toBeNull()
  })

  it('atteint 100 quand toutes les annonces ont une réponse', () => {
    expect(reactivityNote([announced(1), announced(2), announced(3)], 3)).toBe(100)
  })

  it('compte les réponses et ignore les gestes à l’aveugle', () => {
    expect(reactivityNote([announced(1), blind(2), blind(3)], 4)).toBe(25)
  })

  it('ne dépasse pas 100 même avec plus de réponses que d’annonces', () => {
    expect(reactivityNote([announced(1), announced(2), announced(3)], 2)).toBe(100)
  })
})

describe('note finale', () => {
  it('reste celle du calme quand la réactivité n’est pas mesurée', () => {
    expect(finalNote(72, null)).toBe(72)
  })

  it('mélange les deux composantes selon les poids', () => {
    expect(SCORE_CALM_WEIGHT + SCORE_REACTIVITY_WEIGHT).toBeCloseTo(1, 10)
    expect(finalNote(80, 40)).toBe(68)
  })

  it('reste bornée', () => {
    expect(finalNote(100, 100)).toBe(100)
    expect(finalNote(0, 0)).toBe(0)
  })

  it('annule la note quand la ville a débordé', () => {
    expect(finalNote(50, null, true)).toBe(0)
    expect(finalNote(90, 90, true)).toBe(0)
    expect(finalNote(90, null, false)).toBe(90)
  })

  it('range la note dans les paliers des statistiques', () => {
    expect(noteLevel(10)).toBe('faible')
    expect(noteLevel(30)).toBe('moyen')
    expect(noteLevel(55)).toBe('solide')
    expect(noteLevel(90)).toBe('excellent')
  })
})

describe('fin de partie', () => {
  it('reste en cours tant que le temps et la ville tiennent', () => {
    expect(gameOutcome(10, HORIZON, null)).toBe('en-cours')
  })

  it('se termine à l’horizon', () => {
    expect(gameOutcome(HORIZON, HORIZON, null)).toBe('horizon')
    expect(gameOutcome(HORIZON + 5, HORIZON, null)).toBe('horizon')
  })

  it('se termine au débordement, avant l’horizon', () => {
    expect(gameOutcome(12, HORIZON, 12)).toBe('debordement')
    expect(gameOutcome(11, HORIZON, 12)).toBe('en-cours')
  })

  it('donne la priorité au débordement sur l’horizon', () => {
    expect(gameOutcome(HORIZON, HORIZON, 20)).toBe('debordement')
  })
})

describe('détail complet', () => {
  it('reste reproductible et borné', () => {
    const first = scoreBreakdown(30, ZONES, 50, { horizon: HORIZON, seed: 7 })
    const second = scoreBreakdown(30, ZONES, 50, { horizon: HORIZON, seed: 7 })

    expect(first).toEqual(second)
    expect(first.note).toBeGreaterThanOrEqual(0)
    expect(first.note).toBeLessThanOrEqual(100)
    expect(first.maxScore).toBe(ZONES.length * HORIZON)
  })

  it('part à 50 quand rien n’a encore bougé', () => {
    const breakdown = scoreBreakdown(0, ZONES, 50, { horizon: HORIZON, seed: 7 })
    expect(breakdown.score).toBe(0)
    expect(breakdown.calme).toBe(50)
    expect(breakdown.note).toBe(50)
    expect(breakdown.outcome).toBe('en-cours')
  })

  it('plafonne les pas comptés à l’horizon', () => {
    const breakdown = scoreBreakdown(HORIZON + 99, ZONES, 50, { horizon: HORIZON, seed: 7 })
    expect(breakdown.ticks).toBe(HORIZON)
    expect(breakdown.outcome).toBe('horizon')
  })

  it('arrête le score au débordement et fige la note', () => {
    const early = scoreBreakdown(60, PARIS, 50, {
      horizon: GAME_HORIZON_TICKS,
      seed: DEFAULT_SEED,
    })
    expect(early.outcome).toBe('debordement')
    expect(early.ticks).toBe(early.defeatTick)
    expect(early.ticks).toBeLessThan(60)
    expect(early.note).toBe(0)

    const later = scoreBreakdown(600, PARIS, 50, {
      horizon: GAME_HORIZON_TICKS,
      seed: DEFAULT_SEED,
    })
    expect(later).toEqual(early)
  })

  it('garde la note du calme tant que la ville tient', () => {
    const safe = scoreBreakdown(240, PARIS, 50, {
      horizon: GAME_HORIZON_TICKS,
      seed: DEFAULT_SEED,
      defeatThreshold: 99,
    })
    expect(safe.outcome).toBe('en-cours')
    expect(safe.ticks).toBe(240)
    expect(safe.note).toBe(safe.calme)
  })

  it('laisse la réactivité non mesurée par défaut', () => {
    const breakdown = scoreBreakdown(10, ZONES, 50, { horizon: HORIZON })
    expect(breakdown.reactivite).toBeNull()
    expect(breakdown.note).toBe(breakdown.calme)
  })

  it('applique les poids dès qu’une réactivité est fournie', () => {
    const breakdown = scoreBreakdown(10, ZONES, 50, {
      horizon: HORIZON,
      interventions: [{ tick: 3, zoneId: 1, announced: true }],
      announcements: 4,
    })
    expect(breakdown.reactivite).toBe(25)
    expect(breakdown.note).toBe(finalNote(breakdown.calme, 25))
  })
})

describe('calibrage sur la graine de départ', () => {
  // Ces tests ne fixent pas un barème : ils vérifient que les réglages livrés
  // produisent une partie qui peut se terminer, et dans quel ordre de grandeur.
  // Recalibrer `balance.ts` peut les faire échouer, et c'est voulu : un seuil
  // devenu inatteignable ou une défaite immédiate doivent se voir ici.
  it('atteint le débordement sur l’horizon d’une partie passive', () => {
    const run = timeline(GAME_HORIZON_TICKS, PARIS, 50, DEFAULT_SEED)
    expect(run.defeatTick).not.toBeNull()
    expect(run.defeatTick).toBeLessThanOrEqual(GAME_HORIZON_TICKS)
    expect(run.peakCritical).toBeGreaterThanOrEqual(DEFEAT_CRITICAL_ZONES)
  })

  it('laisse la ville se dégrader : le score d’une partie passive est négatif', () => {
    const score = cumulativeScore(GAME_HORIZON_TICKS, PARIS, 50, DEFAULT_SEED)
    expect(score).toBeLessThan(0)
  })

  it('garde le seuil dans les zones existantes', () => {
    expect(DEFEAT_CRITICAL_ZONES).toBeGreaterThan(0)
    expect(DEFEAT_CRITICAL_ZONES).toBeLessThanOrEqual(PARIS.length)
  })

  it('garde des pas entiers et un horizon en journées complètes', () => {
    expect(Number.isInteger(GAME_HORIZON_TICKS)).toBe(true)
    expect(GAME_HORIZON_TICKS % TICKS_PER_DAY).toBe(0)
  })

  it('retrouve la tension courante du module de tension', () => {
    expect(timeline(37, ZONES, 50, SEED).tension).toEqual(tensionAt(37, ZONES, 50, SEED))
  })
})

describe('effets des interventions dans le score', () => {
  it('retrouve la tension du module de tension, effets compris', () => {
    // La note et la tension affichée descendent du même repli : même graine,
    // mêmes effets, même trajectoire.
    const shifts: readonly TensionShift[] = [
      { tick: 10, confiance: 80, deltas: { 1: -1, 2: -2 } },
      { tick: 20, confiance: 90, deltas: { 3: 1 } },
    ]
    expect(timeline(30, ZONES, 50, SEED, 99, shifts).tension).toEqual(
      tensionAt(30, ZONES, 50, SEED, shifts),
    )
  })

  it('un effet calmant fort repousse le débordement de la ville', () => {
    // Sur la graine de calibration, la ville déborde sans action (confiance 50).
    // Une confiance publiée au maximum dès le pas 0 contient la dérive.
    const base = timeline(GAME_HORIZON_TICKS, PARIS, 50, DEFAULT_SEED)
    const calm: readonly TensionShift[] = [{ tick: 0, confiance: 100, deltas: {} }]
    const settled = timeline(GAME_HORIZON_TICKS, PARIS, 50, DEFAULT_SEED, DEFEAT_CRITICAL_ZONES, calm)

    expect(base.defeatTick).not.toBeNull()
    expect(settled.peakCritical).toBeLessThan(base.peakCritical)
  })

  it('une confiance publiée plus haute élève la note de calme', () => {
    // La confiance publiée au pas 0 remplace la confiance de base sur toute la
    // période : la ville chauffe moins, le calme mesuré est meilleur.
    const shifts: readonly TensionShift[] = [{ tick: 0, confiance: 100, deltas: {} }]
    const without = scoreBreakdown(40, ZONES, 50, { horizon: HORIZON, seed: SEED })
    const withShift = scoreBreakdown(40, ZONES, 50, { horizon: HORIZON, seed: SEED, shifts })
    expect(withShift.calme).toBeGreaterThan(without.calme)
  })

  it('mélange calme et réactivité dès qu’une intervention est au journal', () => {
    const interventions = [{ tick: 3, zoneId: 1, announced: true }]
    const breakdown = scoreBreakdown(20, ZONES, 50, {
      horizon: HORIZON,
      seed: SEED,
      interventions,
      announcements: 2,
    })
    expect(breakdown.reactivite).toBe(50)
    expect(breakdown.note).toBe(finalNote(breakdown.calme, 50))
  })
})

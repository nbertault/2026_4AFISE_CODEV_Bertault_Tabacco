import { describe, expect, it } from 'vitest'
import {
  CALM_AT_FULL,
  CALM_AT_ZERO,
  ESCALATION_AT_FULL,
  ESCALATION_AT_ZERO,
  STAT_MAX,
  STAT_MIN,
} from './balance'
import {
  DEFAULT_SEED,
  LEAD_MAX,
  NO_WARNINGS,
  TENSION_MAX,
  createInitialTension,
  deescalateChance,
  escalateChance,
  leadTicks,
  nextChanges,
  tensionAt,
  tickTension,
  warnedZones,
  type TensionMap,
} from './tension'

const ZONES = Array.from({ length: 20 }, (_, index) => index + 1)

const LOW_CONFIANCE = STAT_MIN
const NEUTRAL_CONFIANCE = (STAT_MIN + STAT_MAX) / 2
const HIGH_CONFIANCE = STAT_MAX

function sum(tension: TensionMap): number {
  return ZONES.reduce((total, id) => total + (tension[id] ?? 0), 0)
}

describe('tension des arrondissements', () => {
  it('part du calme sur toutes les zones', () => {
    const tension = createInitialTension(ZONES)
    for (const id of ZONES) {
      expect(tension[id]).toBe(0)
    }
  })

  it('reste au calme tant que le temps n’a pas avancé', () => {
    expect(sum(tensionAt(0, ZONES, NEUTRAL_CONFIANCE))).toBe(0)
  })

  it('monte plus souvent quand la confiance est basse', () => {
    expect(escalateChance(LOW_CONFIANCE)).toBeGreaterThan(
      escalateChance(NEUTRAL_CONFIANCE),
    )
    expect(escalateChance(NEUTRAL_CONFIANCE)).toBeGreaterThan(
      escalateChance(HIGH_CONFIANCE),
    )
  })

  it('descend plus souvent quand la confiance est haute', () => {
    expect(deescalateChance(HIGH_CONFIANCE)).toBeGreaterThan(
      deescalateChance(NEUTRAL_CONFIANCE),
    )
    expect(deescalateChance(NEUTRAL_CONFIANCE)).toBeGreaterThan(
      deescalateChance(LOW_CONFIANCE),
    )
  })

  it('atteint les bornes déclarées dans les réglages', () => {
    expect(escalateChance(STAT_MIN)).toBeCloseTo(ESCALATION_AT_ZERO, 10)
    expect(escalateChance(STAT_MAX)).toBeCloseTo(ESCALATION_AT_FULL, 10)
    expect(deescalateChance(STAT_MIN)).toBeCloseTo(CALM_AT_ZERO, 10)
    expect(deescalateChance(STAT_MAX)).toBeCloseTo(CALM_AT_FULL, 10)
  })

  it('borne la confiance hors intervalle', () => {
    expect(escalateChance(-50)).toBe(escalateChance(STAT_MIN))
    expect(escalateChance(400)).toBe(escalateChance(STAT_MAX))
  })

  it('reste bornée entre 0 et 3 sur une longue partie', () => {
    for (const confiance of [LOW_CONFIANCE, NEUTRAL_CONFIANCE, HIGH_CONFIANCE]) {
      const tension = tensionAt(500, ZONES, confiance)
      for (const id of ZONES) {
        expect([0, 1, 2, 3]).toContain(tension[id])
        expect(tension[id]).toBeLessThanOrEqual(TENSION_MAX)
      }
    }
  })

  it('rejoue la même partie à confiance égale', () => {
    expect(tensionAt(40, ZONES, NEUTRAL_CONFIANCE)).toEqual(
      tensionAt(40, ZONES, NEUTRAL_CONFIANCE),
    )
  })

  it('change de partie à graine différente', () => {
    expect(tensionAt(40, ZONES, NEUTRAL_CONFIANCE, 1)).not.toEqual(
      tensionAt(40, ZONES, NEUTRAL_CONFIANCE, 2),
    )
  })

  it('fait réellement évoluer les zones avec le temps', () => {
    expect(sum(tensionAt(24, ZONES, NEUTRAL_CONFIANCE))).toBeGreaterThan(0)
  })

  it('chauffe plus vite avec une confiance basse qu’avec une confiance haute', () => {
    const low = sum(tensionAt(40, ZONES, LOW_CONFIANCE))
    const high = sum(tensionAt(40, ZONES, HIGH_CONFIANCE))
    expect(low).toBeGreaterThan(high)
  })

  it('ne mute jamais la table reçue', () => {
    const previous: TensionMap = createInitialTension(ZONES)
    const snapshot = { ...previous }
    tickTension(previous, LOW_CONFIANCE, ZONES, 0)
    expect(previous).toEqual(snapshot)
  })

  it('renvoie une zone pour chaque identifiant demandé', () => {
    const tension = tickTension(
      createInitialTension(ZONES),
      NEUTRAL_CONFIANCE,
      ZONES,
      3,
    )
    expect(Object.keys(tension).map(Number).sort((a, b) => a - b)).toEqual(ZONES)
  })

  it('ne descend pas sous zéro ni au-dessus du maximum', () => {
    const calm: TensionMap = { 1: 0 }
    const maxed: TensionMap = { 1: 3 }
    expect(tickTension(calm, HIGH_CONFIANCE, [1], 0)[1]).toBe(0)
    expect(tickTension(maxed, LOW_CONFIANCE, [1], 0)[1]).toBe(3)
  })

  it('utilise la graine par défaut quand on la tait', () => {
    expect(tensionAt(12, ZONES, NEUTRAL_CONFIANCE)).toEqual(
      tensionAt(12, ZONES, NEUTRAL_CONFIANCE, DEFAULT_SEED),
    )
  })

  it('ignore un nombre de pas négatif', () => {
    expect(sum(tensionAt(-5, ZONES, NEUTRAL_CONFIANCE))).toBe(0)
  })

  it('ne fait pas dépendre une zone des autres', () => {
    const all = tensionAt(30, ZONES, NEUTRAL_CONFIANCE)
    const single = tensionAt(30, [11], NEUTRAL_CONFIANCE)
    expect(single[11]).toBe(all[11])
  })

  it('n’accepte pas les statistiques complètes', () => {
    // L'effectif ne doit pas pouvoir entrer dans l'équation : la signature ne
    // prend qu'un nombre, et passer les statistiques entières ne compile pas.
    // Le test échoue à la compilation si quelqu'un élargit le paramètre.
    // @ts-expect-error — `PlayerStats` n'est pas un nombre de confiance.
    const rejected = () => escalateChance({ effectifs: 0, confiance: 50, renseignement: 0 })
    expect(rejected).toBeTypeOf('function')
  })
})

describe('anticipation par le renseignement', () => {
  it('n’annonce rien à renseignement nul', () => {
    expect(leadTicks(0)).toBe(0)
  })

  it('annonce plus tôt quand le renseignement monte', () => {
    const quarter = leadTicks(STAT_MAX / 4)
    const half = leadTicks(STAT_MAX / 2)
    expect(quarter).toBeGreaterThan(0)
    expect(half).toBeGreaterThan(quarter)
    expect(leadTicks(STAT_MAX)).toBe(LEAD_MAX)
  })

  it('ne dépasse jamais l’avance maximale', () => {
    expect(leadTicks(STAT_MAX * 10)).toBe(LEAD_MAX)
    expect(leadTicks(-10)).toBe(0)
  })

  it('annonce les zones dont le changement tombe dans l’avance', () => {
    const offsets: Record<number, number | null> = { 1: 1, 2: 3, 3: 5, 4: null }
    const connus = [1, 2, 3]

    for (const renseignement of [STAT_MIN, STAT_MAX / 4, STAT_MAX / 2, STAT_MAX]) {
      const lead = leadTicks(renseignement)
      const attendu = connus.filter((id) => {
        const offset = offsets[id]
        return offset !== null && offset <= lead
      })
      expect([...warnedZones(offsets, renseignement)]).toEqual(attendu)
    }
  })

  it('rend un ensemble partagé quand rien n’est annoncé', () => {
    expect(warnedZones({ 1: 0 }, 0)).toBe(NO_WARNINGS)
  })

  it('trouve le prochain changement de chaque zone', () => {
    const tension = createInitialTension(ZONES)
    const offsets = nextChanges(tension, NEUTRAL_CONFIANCE, ZONES, 0)
    const found = ZONES.map((id) => offsets[id]).filter((value) => value !== null)
    expect(found.length).toBeGreaterThan(0)
    for (const offset of found) {
      expect(offset).toBeGreaterThanOrEqual(1)
      expect(offset).toBeLessThanOrEqual(LEAD_MAX)
    }
  })

  it('ne voit rien au-delà de l’horizon', () => {
    const tension = createInitialTension(ZONES)
    expect(Object.values(nextChanges(tension, NEUTRAL_CONFIANCE, ZONES, 0, 0))).toEqual(
      ZONES.map(() => null),
    )
  })

  it('situe le changement depuis un pas quelconque', () => {
    // Le pas de départ ne doit pas être confondu avec le premier pas simulé :
    // c'est exactement là qu'un décalage d'un cran passerait inaperçu.
    const start = 7
    const tension = tensionAt(start, ZONES, NEUTRAL_CONFIANCE)
    const offsets = nextChanges(tension, NEUTRAL_CONFIANCE, ZONES, start)

    let found = 0
    for (const id of ZONES) {
      const offset = offsets[id]
      if (offset === null) {
        continue
      }
      found += 1
      const before = tensionAt(start + offset - 1, [id], NEUTRAL_CONFIANCE)
      const after = tensionAt(start + offset, [id], NEUTRAL_CONFIANCE)
      expect(before[id]).toBe(tension[id] ?? 0)
      expect(after[id]).not.toBe(tension[id] ?? 0)
    }
    expect(found).toBeGreaterThan(0)
  })

  it('confirme chaque changement annoncé en avançant réellement', () => {
    const tension = createInitialTension(ZONES)
    const offsets = nextChanges(tension, NEUTRAL_CONFIANCE, ZONES, 0)

    for (const id of ZONES) {
      const offset = offsets[id]
      if (offset === null) {
        continue
      }
      const before = tensionAt(offset - 1, [id], NEUTRAL_CONFIANCE)
      const after = tensionAt(offset, [id], NEUTRAL_CONFIANCE)
      expect(before[id]).toBe(tension[id] ?? 0)
      expect(after[id]).not.toBe(tension[id] ?? 0)
    }
  })

  it('ne mute jamais la table reçue', () => {
    const tension = createInitialTension(ZONES)
    const snapshot = { ...tension }
    nextChanges(tension, NEUTRAL_CONFIANCE, ZONES, 0)
    expect(tension).toEqual(snapshot)
  })
})

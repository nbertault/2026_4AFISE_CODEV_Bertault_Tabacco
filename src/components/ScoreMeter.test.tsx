import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SEED, GAME_HORIZON_TICKS } from '../game/balance'
import { scoreBreakdown, type ScoreBreakdown } from '../game/score'
import { ScoreMeter } from './ScoreMeter'

/**
 * Rendu statique : le markup réel est vérifié sans DOM ni navigateur, comme
 * pour les autres composants du projet.
 */
const PARIS = Array.from({ length: 20 }, (_, index) => index + 1)

/** Seuil inatteignable : la partie court jusqu'à l'horizon sans déborder. */
function breakdown(ticks: number): ScoreBreakdown {
  return scoreBreakdown(ticks, PARIS, 50, {
    horizon: GAME_HORIZON_TICKS,
    seed: DEFAULT_SEED,
    defeatThreshold: 99,
  })
}

/** Seuil livré : la ville déborde avant l'horizon. */
function defeatingBreakdown(ticks: number): ScoreBreakdown {
  return scoreBreakdown(ticks, PARIS, 50, {
    horizon: GAME_HORIZON_TICKS,
    seed: DEFAULT_SEED,
  })
}

function render(value: ScoreBreakdown): string {
  return renderToStaticMarkup(<ScoreMeter breakdown={value} />)
}

describe('note de la partie', () => {
  it('nomme la région et sépare la note du maximum', () => {
    const html = render(breakdown(0))
    expect(html).toContain('aria-label="Score de la partie"')
    expect(html).toContain('Note')
    expect(html).toContain('>50<')
    expect(html).toContain('/ 100')
  })

  it('écrit le palier en clair, pas seulement en couleur', () => {
    const html = render(breakdown(0))
    expect(html).toContain('Solide')
    expect(html).toContain('data-level="solide"')
  })

  it('affiche le jour courant et le dernier jour de l’horizon', () => {
    expect(render(breakdown(0))).toContain('Jour 1 / 31')
    expect(render(breakdown(240))).toContain('Jour 6 / 31')
  })

  it('garde la jauge décorative et proportionne la progression', () => {
    const mid = render(breakdown(GAME_HORIZON_TICKS / 2))
    expect(mid).toContain('aria-hidden="true"')
    expect(mid).toContain('width:50%')
  })

  it('plafonne la progression à la fin de la partie', () => {
    expect(render(breakdown(GAME_HORIZON_TICKS))).toContain('width:100%')
  })

  it('n’affiche l’alerte critique que lorsqu’il y a des zones critiques', () => {
    expect(render(breakdown(0))).not.toContain('critique')
    expect(render(defeatingBreakdown(60))).toContain('critique')
  })

  it('suit une note basse jusqu’à son palier', () => {
    const html = render(breakdown(GAME_HORIZON_TICKS))
    expect(html).toContain('data-level="faible"')
    expect(html).toContain('Faible')
  })

  it('s’arrête sur le pas du débordement, pas sur l’horloge du joueur', () => {
    // La ville déborde au pas 35 (jour 2, 01:30) : la jauge et la date doivent
    // s’y arrêter, même si l’horloge a avancé plus loin.
    const html = render(defeatingBreakdown(600))
    expect(html).toContain('Jour 2 / 31')
    expect(html).toContain('width:2%')
    expect(html).toContain('>0<')
  })
})

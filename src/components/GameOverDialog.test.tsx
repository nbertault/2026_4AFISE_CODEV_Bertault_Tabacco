import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { DEFAULT_SEED, GAME_HORIZON_TICKS } from '../game/balance'
import { scoreBreakdown, type ScoreBreakdown } from '../game/score'
import { GameOverDialog } from './GameOverDialog'

const PARIS = Array.from({ length: 20 }, (_, index) => index + 1)

/** Fin par écoulement du temps : seuil de débordement inatteignable. */
function horizonEnd(): ScoreBreakdown {
  return scoreBreakdown(GAME_HORIZON_TICKS, PARIS, 50, {
    horizon: GAME_HORIZON_TICKS,
    seed: DEFAULT_SEED,
    defeatThreshold: 99,
  })
}

/** Fin par débordement : le seuil livré est atteint bien avant l'horizon. */
function overflowEnd(): ScoreBreakdown {
  return scoreBreakdown(60, PARIS, 50, {
    horizon: GAME_HORIZON_TICKS,
    seed: DEFAULT_SEED,
  })
}

function render(value: ScoreBreakdown): string {
  const outcome = value.outcome
  if (outcome === 'en-cours') {
    throw new Error('le dialogue exige une partie terminée')
  }
  return renderToStaticMarkup(
    <GameOverDialog breakdown={value} outcome={outcome} onReplay={() => undefined} />,
  )
}

describe('écran de fin de partie', () => {
  it('est une vraie modale, nommée par son titre', () => {
    const html = render(horizonEnd())
    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-modal="true"')
    expect(html).toContain('aria-labelledby="game-over-title"')
    expect(html).toContain('aria-describedby="game-over-summary"')
    expect(html).toContain('id="game-over-title"')
  })

  it('dit pourquoi la partie est finie', () => {
    expect(render(horizonEnd())).toContain('Le mois est écoulé')
    expect(render(overflowEnd())).toContain('La ville a débordé')
  })

  it('donne la note en clair, avec son palier', () => {
    const html = render(horizonEnd())
    expect(html).toContain('/ 100')
    expect(html).toContain('palier')
    expect(html).toContain('data-level=')
  })

  it('avoue que la réactivité n’est pas mesurée plutôt que d’afficher zéro', () => {
    const html = render(horizonEnd())
    expect(html).toContain('Non mesurée')
    expect(html).toContain('v1.5.0')
    expect(html).toContain('<dt>Réactivité</dt>')
  })

  it('date la fin sur l’horizon, pas sur l’horloge du joueur', () => {
    expect(render(horizonEnd())).toContain('Jour 31, 08:00')
  })

  it('date la fin sur le débordement quand il y en a un', () => {
    const html = render(overflowEnd())
    expect(html).toContain('Jour 2, 01:30')
    expect(html).toContain('Pic de zones critiques')
  })

  it('n’accorde aucune note à une ville débordée', () => {
    const html = render(overflowEnd())
    expect(html).toContain('note finale est nulle')
    expect(html).toContain('>0<')
    expect(html).toContain('Faible')
  })

  it('n’offre que Rejouer comme sortie', () => {
    const html = render(horizonEnd())
    const buttons = html.split('<button').length - 1
    expect(buttons).toBe(1)
    expect(html).toContain('Rejouer')
  })
})

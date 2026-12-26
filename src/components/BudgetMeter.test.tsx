import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { INITIAL_BUDGET } from '../game/balance'
import type { Budget } from '../game/budget'
import { BudgetMeter } from './BudgetMeter'

/**
 * Rendu statique : le markup réel est vérifié sans DOM ni navigateur, comme
 * pour les autres composants du projet.
 */
function render(budget: Budget): string {
  return renderToStaticMarkup(<BudgetMeter budget={budget} />)
}

function budget(remaining: number, total = INITIAL_BUDGET): Budget {
  return { total, remaining }
}

describe('jauge de budget', () => {
  it('nomme la région pour les lecteurs d’écran et écrit le montant en euros', () => {
    const html = render(budget(INITIAL_BUDGET))
    expect(html).toContain('aria-label="Budget des interventions"')
    expect(html).toContain('Budget')
    expect(html).toContain('>100\u00a0€<')
    expect(html).not.toContain('>100<')
  })

  it('affiche le budget restant sans plafond ni total', () => {
    const html = render(budget(75))
    expect(html).toContain('>75\u00a0€<')
    expect(html).not.toContain('/ 100')
    expect(html).not.toContain('budget__max')
  })

  it('proportionne la jauge au budget restant', () => {
    expect(render(budget(100))).toContain('width:100%')
    expect(render(budget(50))).toContain('width:50%')
    expect(render(budget(25))).toContain('width:25%')
    expect(render(budget(0))).toContain('width:0%')
  })

  it('borne la jauge sur une valeur aberrante', () => {
    expect(render(budget(250))).toContain('width:100%')
    expect(render({ total: 0, remaining: 0 })).toContain('width:0%')
  })

  it('garde la jauge décorative, hors de l’arbre d’accessibilité', () => {
    const html = render(budget(50))
    expect(html).toContain('class="budget__gauge" aria-hidden="true"')
  })

  it('signale un budget épuisé par un attribut, pas seulement par la couleur', () => {
    expect(render(budget(0))).toContain('data-empty="true"')
    expect(render(budget(25))).toContain('data-empty="false"')
  })

  it('ne met pas le montant en aria-live', () => {
    expect(render(budget(50))).not.toContain('aria-live')
  })
})

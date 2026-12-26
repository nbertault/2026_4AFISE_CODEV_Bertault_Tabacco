import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { INITIAL_BUDGET } from '../game/balance'
import type { Budget } from '../game/budget'
import { BudgetShareChoice } from './BudgetShareChoice'

/**
 * Rendu statique : le markup réel est vérifié sans DOM ni navigateur, comme
 * pour les autres composants du projet.
 */
function render(budget: Budget): string {
  return renderToStaticMarkup(<BudgetShareChoice budget={budget} onSelect={() => {}} />)
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('choix de la part du budget', () => {
  it('nomme le groupe et laisse le choix accessible au clavier', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: INITIAL_BUDGET })
    expect(html).toContain('Part du budget à engager')
    expect(html).toContain('aria-labelledby=')
    expect(count(html, 'type="button"')).toBe(5)
  })

  it('propose les cinq paliers avec leur pourcentage', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: INITIAL_BUDGET })
    expect(count(html, 'class="budget-share__option"')).toBe(5)
    expect(html).toContain('0\u00a0%')
    expect(html).toContain('12,5\u00a0%')
    expect(html).toContain('25\u00a0%')
    expect(html).toContain('37,5\u00a0%')
    expect(html).toContain('50\u00a0%')
  })

  it('écrit le montant en euros de chaque part, calculé sur le budget restant', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: INITIAL_BUDGET })
    expect(html).toContain('0\u00a0€')
    expect(html).toContain('12\u00a0€')
    expect(html).toContain('25\u00a0€')
    expect(html).toContain('37\u00a0€')
    expect(html).toContain('50\u00a0€')
  })

  it('recalcule les montants sur un budget entamé', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: 50 })
    expect(html).toContain('6\u00a0€')
    expect(html).toContain('12\u00a0€')
    expect(html).toContain('18\u00a0€')
    expect(html).toContain('25\u00a0€')
  })

  it('désactive les paliers positifs quand le solde ne suffit plus', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: 1 })
    expect(html).toContain('Solde insuffisant')
    expect(count(html, 'disabled=""')).toBe(4)
    // Le palier 0 reste toujours disponible : il ne débite rien.
    expect(count(html, 'class="budget-share__option"')).toBe(5)
  })

  it('ne met rien en aria-live', () => {
    const html = render({ total: INITIAL_BUDGET, remaining: INITIAL_BUDGET })
    expect(html).not.toContain('aria-live')
  })
})

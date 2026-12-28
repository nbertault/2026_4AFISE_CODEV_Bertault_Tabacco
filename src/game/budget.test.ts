import { describe, expect, it } from 'vitest'
import { BUDGET_SHARE_PERCENTS, INITIAL_BUDGET } from './balance'
import {
  allocateShare,
  budgetRatio,
  createInitialBudget,
  formatBudgetAmount,
  formatSharePercent,
  isSharePercent,
  shareAmount,
  type Budget,
} from './budget'

const FULL: Budget = createInitialBudget()

describe('budget des interventions', () => {
  it('part du budget de départ', () => {
    const budget = createInitialBudget()
    expect(budget.total).toBe(INITIAL_BUDGET)
    expect(budget.remaining).toBe(INITIAL_BUDGET)
  })

  it('formate les montants en euros, espaces insécables comprises', () => {
    expect(formatBudgetAmount(0)).toBe('0\u00a0€')
    expect(formatBudgetAmount(100)).toBe('100\u00a0€')
    expect(formatBudgetAmount(1250)).toBe('1\u202f250\u00a0€')
    expect(formatBudgetAmount(12.6)).toBe('13\u00a0€')
    expect(formatBudgetAmount(-5)).toBe('0\u00a0€')
    expect(formatBudgetAmount(Number.NaN)).toBe('0\u00a0€')
  })

  it('formate les pourcentages des paliers à la française', () => {
    expect(formatSharePercent(0)).toBe('0\u00a0%')
    expect(formatSharePercent(12.5)).toBe('12,5\u00a0%')
    expect(formatSharePercent(25)).toBe('25\u00a0%')
    expect(formatSharePercent(37.5)).toBe('37,5\u00a0%')
    expect(formatSharePercent(50)).toBe('50\u00a0%')
    expect(formatSharePercent(Number.NaN)).toBe('0\u00a0%')
  })

  it('exprime la part restante en proportion du total', () => {
    expect(budgetRatio(FULL)).toBe(1)
    expect(budgetRatio({ total: 100, remaining: 75 })).toBe(0.75)
    expect(budgetRatio({ total: 100, remaining: 0 })).toBe(0)
    expect(budgetRatio({ total: 100, remaining: 150 })).toBe(1)
    expect(budgetRatio({ total: 100, remaining: -10 })).toBe(0)
    expect(budgetRatio({ total: 0, remaining: 0 })).toBe(0)
  })

  it('propose cinq paliers croissants de 0 à 50 %', () => {
    expect(BUDGET_SHARE_PERCENTS).toHaveLength(5)
    expect(BUDGET_SHARE_PERCENTS[0]).toBe(0)
    expect(BUDGET_SHARE_PERCENTS[BUDGET_SHARE_PERCENTS.length - 1]).toBe(50)
    for (let index = 1; index < BUDGET_SHARE_PERCENTS.length; index += 1) {
      expect(BUDGET_SHARE_PERCENTS[index]).toBeGreaterThan(BUDGET_SHARE_PERCENTS[index - 1])
    }
  })

  it('reconnaît les paliers connus et refuse les autres', () => {
    for (const percent of BUDGET_SHARE_PERCENTS) {
      expect(isSharePercent(percent)).toBe(true)
    }
    for (const percent of [-10, 10, 60, 12.5001, Number.NaN]) {
      expect(isSharePercent(percent)).toBe(false)
    }
  })

  it('arrondit la part à l’unité inférieure', () => {
    expect(shareAmount(100, 0)).toBe(0)
    expect(shareAmount(100, 12.5)).toBe(12)
    expect(shareAmount(100, 25)).toBe(25)
    expect(shareAmount(100, 37.5)).toBe(37)
    expect(shareAmount(100, 50)).toBe(50)
    expect(shareAmount(7, 25)).toBe(1)
    expect(shareAmount(5, 50)).toBe(2)
  })

  it('retombe à zéro sur une entrée inutilisable', () => {
    expect(shareAmount(-10, 50)).toBe(0)
    expect(shareAmount(100, -5)).toBe(0)
    expect(shareAmount(Number.NaN, 50)).toBe(0)
    expect(shareAmount(100, Number.POSITIVE_INFINITY)).toBe(0)
  })

  it('débite chaque palier sur le budget restant', () => {
    for (const percent of BUDGET_SHARE_PERCENTS) {
      const result = allocateShare(FULL, percent)
      expect(result.ok).toBe(true)
      if (!result.ok) {
        continue
      }
      const expected = Math.floor((INITIAL_BUDGET * percent) / 100)
      expect(result.share.percent).toBe(percent)
      expect(result.share.amount).toBe(expected)
      expect(result.budget.total).toBe(INITIAL_BUDGET)
      expect(result.budget.remaining).toBe(INITIAL_BUDGET - expected)
    }
  })

  it('ne modifie pas le budget d’origine', () => {
    const before = { ...FULL }
    const result = allocateShare(FULL, 50)
    expect(result.ok).toBe(true)
    expect(FULL).toEqual(before)
  })

  it('calcule la part suivante sur le budget restant, jamais sur le total', () => {
    const first = allocateShare(FULL, 50)
    expect(first.ok).toBe(true)
    if (!first.ok) {
      return
    }
    expect(first.budget.remaining).toBe(50)

    const second = allocateShare(first.budget, 50)
    expect(second.ok).toBe(true)
    if (!second.ok) {
      return
    }
    expect(second.share.amount).toBe(25)
    expect(second.budget.remaining).toBe(25)
    expect(second.budget.total).toBe(INITIAL_BUDGET)
  })

  it('refuse un solde trop faible pour une part positive', () => {
    const low: Budget = { total: INITIAL_BUDGET, remaining: 1 }
    const result = allocateShare(low, 50)
    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.reason).toBe('solde-insuffisant')
    expect(result.budget).toBe(low)

    const empty: Budget = { total: INITIAL_BUDGET, remaining: 0 }
    const zero = allocateShare(empty, 12.5)
    expect(zero.ok).toBe(false)
    if (!zero.ok) {
      expect(zero.reason).toBe('solde-insuffisant')
    }
  })

  it('accepte le palier zéro sans débiter', () => {
    const result = allocateShare(FULL, 0)
    expect(result.ok).toBe(true)
    if (!result.ok) {
      return
    }
    expect(result.share.amount).toBe(0)
    expect(result.budget.remaining).toBe(INITIAL_BUDGET)
  })

  it('refuse un pourcentage hors paliers', () => {
    for (const percent of [10, 60, -25, Number.NaN]) {
      const result = allocateShare(FULL, percent)
      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.reason).toBe('palier-inconnu')
        expect(result.budget).toBe(FULL)
      }
    }
  })

  it('ne rembourse jamais une part débitée', () => {
    let budget = createInitialBudget()
    let debited = 0
    for (let step = 0; step < 10; step += 1) {
      const result = allocateShare(budget, 12.5)
      if (!result.ok) {
        break
      }
      expect(result.budget.remaining).toBeLessThanOrEqual(budget.remaining)
      expect(result.share.amount).toBe(budget.remaining - result.budget.remaining)
      debited += result.share.amount
      budget = result.budget
    }
    expect(debited + budget.remaining).toBe(INITIAL_BUDGET)
  })
})

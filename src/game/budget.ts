/**
 * Budget des interventions.
 *
 * Une réserve entière pour toute la partie. Le joueur n'engage qu'une part à la
 * fois, choisie parmi cinq paliers de 0 à 50 % du budget restant. La part est
 * débitée dès le choix et n'est jamais remboursée : ce qui n'est pas dépensé
 * pendant l'intervention est perdu, seul ce qui n'a pas été alloué reste
 * disponible pour une intervention ultérieure.
 *
 * Les réglages (budget de départ, paliers) vivent dans `balance.ts`.
 */

import { BUDGET_SHARE_PERCENTS, INITIAL_BUDGET } from './balance'

export { BUDGET_SHARE_PERCENTS, INITIAL_BUDGET }

/** Paliers connus : une part se choisit parmi eux, jamais sur mesure. */
export type BudgetSharePercent = (typeof BUDGET_SHARE_PERCENTS)[number]

export interface Budget {
  /** Montant de départ de la partie, jamais modifié. */
  readonly total: number
  /** Ce qu'il reste à allouer, jamais négatif. */
  readonly remaining: number
}

/** Part du budget restant engagée dans une intervention. */
export interface BudgetShare {
  readonly percent: BudgetSharePercent
  /** Montant entier réellement débité. */
  readonly amount: number
}

/** Raison d'un refus d'allocation. */
export type BudgetRefusal = 'palier-inconnu' | 'solde-insuffisant'

export type BudgetAllocation =
  | {
      readonly ok: true
      /** Budget après débit ; un nouvel objet, jamais une mutation. */
      readonly budget: Budget
      /** Part à rattacher à l'intervention qui s'ouvre. */
      readonly share: BudgetShare
    }
  | {
      readonly ok: false
      /** Budget inchangé. */
      readonly budget: Budget
      readonly reason: BudgetRefusal
    }

/** Budget de début de partie, recopié des réglages. */
export function createInitialBudget(): Budget {
  return { total: INITIAL_BUDGET, remaining: INITIAL_BUDGET }
}

/** Vrai si le pourcentage fait partie des paliers connus. */
export function isSharePercent(percent: number): percent is BudgetSharePercent {
  return (BUDGET_SHARE_PERCENTS as readonly number[]).includes(percent)
}

/**
 * Montant formaté pour l'interface, en euros : `100 €`, `1 250 €`.
 *
 * Les milliers sont séparés par une espace fine insécable et le symbole par
 * une espace insécable, comme le veut l'usage français. Le formatage est écrit
 * à la main plutôt que confié à `Intl` : il reste identique d'un navigateur à
 * l'autre et se teste sans dépendre de la locale d'exécution.
 */
export function formatBudgetAmount(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0
  const grouped = String(safe).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')
  return `${grouped}\u00a0€`
}

/**
 * Pourcentage formaté pour l'interface : `12,5 %`, `25 %`.
 *
 * La décimale passe par une virgule et le symbole est précédé d'une espace
 * insécable, sans dépendre de la locale du navigateur.
 */
export function formatSharePercent(percent: number): string {
  if (!Number.isFinite(percent)) {
    return '0\u00a0%'
  }
  const safe = Math.max(0, percent)
  const text = Number.isInteger(safe) ? String(safe) : String(safe).replace('.', ',')
  return `${text}\u00a0%`
}

/** Proportion du budget total encore disponible, bornée entre 0 et 1. */
export function budgetRatio(budget: Budget): number {
  if (!Number.isFinite(budget.total) || budget.total <= 0) {
    return 0
  }
  const ratio = budget.remaining / budget.total
  if (!Number.isFinite(ratio)) {
    return 0
  }
  return Math.min(1, Math.max(0, ratio))
}

/**
 * Montant entier d'une part du budget restant.
 *
 * Arrondi à l'unité inférieure pour ne jamais engager plus que la part
 * annoncée. Une valeur négative ou non finie retombe sur zéro.
 */
export function shareAmount(remaining: number, percent: number): number {
  if (!Number.isFinite(remaining) || !Number.isFinite(percent)) {
    return 0
  }
  const safeRemaining = Math.max(0, Math.floor(remaining))
  const safePercent = Math.max(0, percent)
  return Math.floor((safeRemaining * safePercent) / 100)
}

/**
 * Déduit la part choisie du budget restant et la retourne.
 *
 * Le palier 0 est accepté et ne débite rien. Un palier positif qui n'engage
 * aucune unité entière est refusé : le solde ne permet plus d'intervention. Un
 * pourcentage hors paliers est refusé aussi, pour qu'une valeur venue d'une
 * interface ne contourne pas le plafond de 50 %.
 */
export function allocateShare(budget: Budget, percent: number): BudgetAllocation {
  if (!isSharePercent(percent)) {
    return { ok: false, budget, reason: 'palier-inconnu' }
  }

  const amount = shareAmount(budget.remaining, percent)
  if (percent > 0 && amount <= 0) {
    return { ok: false, budget, reason: 'solde-insuffisant' }
  }

  const next: Budget = {
    total: budget.total,
    remaining: Math.max(0, budget.remaining - amount),
  }
  return { ok: true, budget: next, share: { percent, amount } }
}

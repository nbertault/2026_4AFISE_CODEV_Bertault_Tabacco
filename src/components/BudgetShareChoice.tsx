import { useId } from 'react'
import {
  BUDGET_SHARE_PERCENTS,
  allocateShare,
  formatBudgetAmount,
  formatSharePercent,
  type Budget,
  type BudgetSharePercent,
} from '../game/budget'

interface BudgetShareChoiceProps {
  budget: Budget
  onSelect: (percent: BudgetSharePercent) => void
}

/**
 * Choix de la part du budget engagée dans une intervention.
 *
 * Les cinq paliers sont des boutons ordinaires : tabulation, Entrée et Espace
 * suffisent, sans gestion de focus personnalisée. Le pourcentage et le montant
 * en euros sont écrits en clair dans chaque bouton, donc lus en entier par un
 * lecteur d'écran ; la couleur ne porte aucune information.
 *
 * Un palier dont le montant serait nul faute de solde reste visible mais
 * désactivé, avec la raison écrite : le joueur comprend pourquoi l'option ne
 * répond pas.
 */
export function BudgetShareChoice({ budget, onSelect }: BudgetShareChoiceProps) {
  const titleId = useId()

  return (
    <section className="budget-share" aria-labelledby={titleId}>
      <p className="budget-share__title" id={titleId}>
        Part du budget à engager
      </p>
      <ul className="budget-share__list">
        {BUDGET_SHARE_PERCENTS.map((percent) => {
          const allocation = allocateShare(budget, percent)
          return (
            <li className="budget-share__item" key={percent}>
              <button
                type="button"
                className="budget-share__option"
                disabled={!allocation.ok}
                onClick={() => onSelect(percent)}
              >
                <span className="budget-share__percent">{formatSharePercent(percent)}</span>
                <span className="budget-share__amount">
                  {allocation.ok ? formatBudgetAmount(allocation.share.amount) : 'Solde insuffisant'}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

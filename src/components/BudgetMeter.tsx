import { budgetRatio, formatBudgetAmount, type Budget } from '../game/budget'

interface BudgetMeterProps {
  budget: Budget
}

/**
 * Budget restant, dans la barre supérieure.
 *
 * Le montant est écrit en clair, en euros, donc lisible au lecteur d'écran ;
 * la jauge ne fait que le redoubler visuellement et reste `aria-hidden`. Pas
 * d'`aria-live` : le budget ne bouge qu'à l'ouverture d'une intervention, pas à
 * chaque pas d'horloge.
 */
export function BudgetMeter({ budget }: BudgetMeterProps) {
  const { remaining } = budget
  const empty = remaining <= 0
  const progress = Math.round(budgetRatio(budget) * 100)

  return (
    <section
      className="budget"
      aria-label="Budget des interventions"
      data-empty={empty ? 'true' : 'false'}
    >
      <p className="budget__head">
        <span className="budget__label">Budget</span>
        <span className="budget__value">{formatBudgetAmount(remaining)}</span>
      </p>
      <div className="budget__gauge" aria-hidden="true">
        <div className="budget__fill" style={{ width: `${progress}%` }} />
      </div>
    </section>
  )
}

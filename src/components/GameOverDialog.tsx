import { useEffect, useRef } from 'react'
import { START_CLOCK, advanceTicks, formatClock, formatDay } from '../game/clock'
import { noteLevel, type Outcome, type ScoreBreakdown } from '../game/score'
import { statLevelLabel } from '../game/stats'

interface GameOverDialogProps {
  breakdown: ScoreBreakdown
  /** Fin constatée : `horizon` ou `debordement`. Jamais `en-cours`. */
  outcome: Exclude<Outcome, 'en-cours'>
  onReplay: () => void
}

const TITLES: Record<Exclude<Outcome, 'en-cours'>, string> = {
  horizon: 'Le mois est écoulé',
  debordement: 'La ville a débordé',
}

const REASONS: Record<Exclude<Outcome, 'en-cours'>, string> = {
  horizon: 'La période de suivi se termine. Voici le bilan.',
  debordement:
    'Trop de zones sont passées au niveau critique en même temps : la ville est hors de contrôle, la note finale est nulle.',
}

/**
 * Écran de fin de partie.
 *
 * Seule modale du jeu, et pour une raison précise : contrairement au tiroir
 * Paramètres, il n'y a plus de partie derrière. Le focus y est donc piégé et
 * `Échap` ne rend pas la main — la seule sortie est **Rejouer**, qui relance une
 * partie sur une graine différente.
 *
 * Le panneau prend le focus à l'ouverture : la note est alors lue par le lecteur
 * d'écran juste après le titre, sans annonce en `aria-live`. `Rejouer` est atteint
 * au premier `Tab`.
 */
export function GameOverDialog({ breakdown, outcome, onReplay }: GameOverDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const replayRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    // Le panneau prend le focus, pas le bouton : le lecteur d'écran annonce
    // d'abord le titre et le bilan, puis l'utilisateur atteint « Rejouer » au
    // premier Tab.
    dialogRef.current?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      const dialog = dialogRef.current
      if (!dialog) {
        return
      }
      if (event.key === 'Escape') {
        // Pas de fermeture : la partie est finie, il n'y a rien à retrouver
        // derrière la modale.
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (event.key !== 'Tab') {
        return
      }
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        ),
      )
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (!first || !last) {
        event.preventDefault()
        return
      }
      const active = document.activeElement
      if (!active || !dialog.contains(active)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target.focus()
        return
      }
      if (event.shiftKey && (active === first || active === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && active === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown, true)
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [])

  const { note, calme, reactivite, peakCritical, ticks } = breakdown
  const level = noteLevel(note)
  // `ticks` est déjà plafonné à l'horizon ou au pas de la défaite : c'est
  // exactement l'instant que le score mesure, donc celui qu'il faut dater.
  const endClock = advanceTicks(START_CLOCK, ticks)

  return (
    <div className="game-over">
      <div
        className="game-over__panel"
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="game-over-title"
        aria-describedby="game-over-summary"
        tabIndex={-1}
      >
        <header className="game-over__header">
          <p className="game-over__eyebrow">Fin de partie</p>
          <h2 className="game-over__title" id="game-over-title">
            {TITLES[outcome]}
          </h2>
          <p className="game-over__reason" id="game-over-summary">
            {REASONS[outcome]} Note finale : <strong>{note} sur 100</strong>, palier{' '}
            {statLevelLabel(note).toLowerCase()}.
          </p>
        </header>

        <p className="game-over__score">
          <span className="game-over__value" data-level={level}>
            {note}
          </span>
          <span className="game-over__max">/ 100</span>
          <span className="game-over__level">{statLevelLabel(note)}</span>
        </p>

        <dl className="game-over__detail">
          <div className="game-over__row">
            <dt>Calme maintenu</dt>
            <dd>{calme} / 100</dd>
          </div>
          <div className="game-over__row">
            <dt>Réactivité</dt>
            <dd>
              {reactivite === null
                ? 'Non mesurée — les actions du joueur arrivent en v1.5.0'
                : `${reactivite} / 100`}
            </dd>
          </div>
          <div className="game-over__row">
            <dt>Pic de zones critiques</dt>
            <dd>
              {peakCritical} zone{peakCritical > 1 ? 's' : ''}
            </dd>
          </div>
          <div className="game-over__row">
            <dt>Fin</dt>
            <dd>{`${formatDay(endClock)}, ${formatClock(endClock)}`}</dd>
          </div>
        </dl>

        <footer className="game-over__foot">
          <button type="button" className="game-over__replay" onClick={onReplay} ref={replayRef}>
            Rejouer
          </button>
          <p className="game-over__hint">
            Une nouvelle partie démarre sur une autre graine : mêmes règles, autre tirage.
          </p>
        </footer>
      </div>
    </div>
  )
}

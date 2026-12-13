import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import {
  CLOCK_SPEEDS,
  STATS_DISPLAYS,
  TEXT_SIZES,
  THEMES,
  type ClockSpeed,
  type Preferences,
  type StatsDisplay,
  type TextSize,
  type ThemeMode,
} from '../game/preferences'

interface SettingsPanelProps {
  /** Identifiant du panneau, référencé par `aria-controls` sur le bouton. */
  id: string
  preferences: Preferences
  onChange: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  onReset: () => void
  onClose: () => void
  /** Bouton d'ouverture : il reprend le focus quand la fermeture vient du clavier. */
  returnFocusTo: RefObject<HTMLButtonElement | null>
}

const CLOCK_SPEED_LABELS: Record<ClockSpeed, string> = {
  lent: 'Lent',
  normal: 'Normal',
  rapide: 'Rapide',
}

const TEXT_SIZE_LABELS: Record<TextSize, string> = {
  normal: 'Normal',
  grand: 'Grand',
}

const THEME_LABELS: Record<ThemeMode, string> = {
  clair: 'Clair',
  sombre: 'Sombre',
  auto: 'Système',
}

const STATS_DISPLAY_LABELS: Record<StatsDisplay, string> = {
  complet: 'Complet',
  barre: 'Barre seule',
  chiffre: 'Chiffre seul',
}

/**
 * Panneau de préférences du joueur.
 *
 * Volontairement non modal : pas de `role="dialog"`, pas de fond assombri, pas
 * de piège de focus. Le jeu reste lisible derrière, seule la souris ferme le
 * panneau à l'extérieur ; la tabulation peut en sortir sans le refermer.
 *
 * Aucune statistique n'est exposée ici : le panneau ne fait que des préférences
 * d'usage, jamais des valeurs de jeu.
 */
export function SettingsPanel({
  id,
  preferences,
  onChange,
  onReset,
  onClose,
  returnFocusTo,
}: SettingsPanelProps) {
  const panelRef = useRef<HTMLElement>(null)
  // Le focus n'est rendu au bouton que si la fermeture vient du clavier ou du
  // bouton « Fermer » : un clic sur la carte doit laisser le focus où il est.
  const restoreFocusRef = useRef(false)
  const [status, setStatus] = useState('')

  const closeFromKeyboard = () => {
    restoreFocusRef.current = true
    onClose()
  }

  useEffect(() => {
    const trigger = returnFocusTo.current
    const panel = panelRef.current
    // Le premier réglage, pas le bouton « Fermer » : au clavier, on entre
    // directement dans le contenu. Repli sur le bouton si le corps est vide.
    const firstField =
      panel?.querySelector<HTMLElement>('.settings-panel__body input') ??
      panel?.querySelector<HTMLElement>('button')
    firstField?.focus()
    return () => {
      if (restoreFocusRef.current) {
        trigger?.focus()
      }
    }
  }, [returnFocusTo])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        restoreFocusRef.current = true
        onClose()
      }
    }

    const handlePointerDown = (event: PointerEvent) => {
      const panel = panelRef.current
      const trigger = returnFocusTo.current
      const target = event.target as Node | null
      if (!panel || !target) {
        return
      }
      // Le bouton d'ouverture gère lui-même la bascule : l'ignorer évite de
      // fermer puis rouvrir dans le même geste.
      if (panel.contains(target) || trigger?.contains(target)) {
        return
      }
      restoreFocusRef.current = false
      onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [onClose, returnFocusTo])

  const handleReset = () => {
    onReset()
    setStatus('Préférences rétablies.')
  }

  return (
    <aside className="settings-panel" id={id} aria-labelledby={`${id}-title`} ref={panelRef}>
      <header className="settings-panel__header">
        <h2 className="settings-panel__title" id={`${id}-title`}>
          Paramètres
        </h2>
        <button type="button" className="settings-panel__close" onClick={closeFromKeyboard}>
          Fermer
        </button>
      </header>

      <div className="settings-panel__body">
        <section className="settings-group" aria-labelledby={`${id}-interface`}>
          <h3 className="settings-group__title" id={`${id}-interface`}>
            Interface
          </h3>

          <fieldset className="settings-field">
            <legend className="settings-field__label">Taille du texte</legend>
            <div className="settings-field__choices">
              {TEXT_SIZES.map((value) => (
                <label className="settings-choice" key={value}>
                  <input
                    type="radio"
                    name={`${id}-text-size`}
                    value={value}
                    checked={preferences.textSize === value}
                    onChange={() => onChange('textSize', value)}
                  />
                  <span>{TEXT_SIZE_LABELS[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="settings-field">
            <legend className="settings-field__label">Thème</legend>
            <div className="settings-field__choices">
              {THEMES.map((value) => (
                <label className="settings-choice" key={value}>
                  <input
                    type="radio"
                    name={`${id}-theme`}
                    value={value}
                    checked={preferences.theme === value}
                    onChange={() => onChange('theme', value)}
                  />
                  <span>{THEME_LABELS[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="settings-field settings-field--switch">
            <span className="settings-field__label">Contraste élevé</span>
            <input
              type="checkbox"
              className="settings-switch"
              checked={preferences.highContrast}
              onChange={(event) => onChange('highContrast', event.target.checked)}
            />
          </label>

          <label className="settings-field settings-field--switch">
            <span className="settings-field__label">Réduire les animations</span>
            <input
              type="checkbox"
              className="settings-switch"
              checked={preferences.reduceMotion}
              onChange={(event) => onChange('reduceMotion', event.target.checked)}
            />
          </label>
        </section>

        <section className="settings-group" aria-labelledby={`${id}-jeu`}>
          <h3 className="settings-group__title" id={`${id}-jeu`}>
            Jeu
          </h3>

          <fieldset className="settings-field">
            <legend className="settings-field__label">Vitesse de l'horloge</legend>
            <div className="settings-field__choices">
              {CLOCK_SPEEDS.map((value) => (
                <label className="settings-choice" key={value}>
                  <input
                    type="radio"
                    name={`${id}-clock-speed`}
                    value={value}
                    checked={preferences.clockSpeed === value}
                    onChange={() => onChange('clockSpeed', value)}
                  />
                  <span>{CLOCK_SPEED_LABELS[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="settings-field settings-field--switch">
            <span className="settings-field__label">Démarrer en pause</span>
            <input
              type="checkbox"
              className="settings-switch"
              checked={preferences.startPaused}
              onChange={(event) => onChange('startPaused', event.target.checked)}
            />
          </label>
        </section>

        <section className="settings-group" aria-labelledby={`${id}-affichage`}>
          <h3 className="settings-group__title" id={`${id}-affichage`}>
            Affichage
          </h3>

          <label className="settings-field settings-field--switch">
            <span className="settings-field__label">Étiquettes sur la carte</span>
            <input
              type="checkbox"
              className="settings-switch"
              checked={preferences.mapLabels}
              onChange={(event) => onChange('mapLabels', event.target.checked)}
            />
          </label>

          <fieldset className="settings-field">
            <legend className="settings-field__label">Statistiques</legend>
            <div className="settings-field__choices">
              {STATS_DISPLAYS.map((value) => (
                <label className="settings-choice" key={value}>
                  <input
                    type="radio"
                    name={`${id}-stats-display`}
                    value={value}
                    checked={preferences.statsDisplay === value}
                    onChange={() => onChange('statsDisplay', value)}
                  />
                  <span>{STATS_DISPLAY_LABELS[value]}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        <section className="settings-group" aria-labelledby={`${id}-systeme`}>
          <h3 className="settings-group__title" id={`${id}-systeme`}>
            Système
          </h3>
          <button type="button" className="settings-panel__reset" onClick={handleReset}>
            Réinitialiser les préférences
          </button>
          <p className="settings-panel__status" role="status">
            {status}
          </p>
        </section>
      </div>
    </aside>
  )
}

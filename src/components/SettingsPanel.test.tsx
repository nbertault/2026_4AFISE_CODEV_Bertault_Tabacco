import { createRef } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SettingsPanel } from './SettingsPanel'
import { DEFAULT_PREFERENCES, type Preferences } from '../game/preferences'

/**
 * Rendu statique : ces tests vérifient le markup produit sans navigateur ni DOM.
 * Les interactions réelles — Échap, clic extérieur, restitution du focus — se
 * vérifient dans le navigateur, pas ici.
 */
function render(preferences: Preferences = DEFAULT_PREFERENCES): string {
  return renderToStaticMarkup(
    <SettingsPanel
      id="settings-panel"
      preferences={preferences}
      onChange={() => undefined}
      onReset={() => undefined}
      onClose={() => undefined}
      returnFocusTo={createRef<HTMLButtonElement>()}
    />,
  )
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('panneau de paramètres', () => {
  it('ne se présente pas comme une modale', () => {
    const html = render()
    expect(html.includes('role="dialog"')).toBe(false)
    expect(html.includes('aria-modal')).toBe(false)
    expect(html.includes('<aside')).toBe(true)
  })

  it('porte un nom accessible', () => {
    const html = render()
    expect(html.includes('id="settings-panel"')).toBe(true)
    expect(html.includes('aria-labelledby="settings-panel-title"')).toBe(true)
    expect(html.includes('<h2 class="settings-panel__title" id="settings-panel-title">')).toBe(true)
  })

  it('range les réglages en quatre sections', () => {
    const html = render()
    for (const section of ['Interface', 'Jeu', 'Affichage', 'Système']) {
      expect(html.includes(`>${section}</h3>`)).toBe(true)
    }
  })

  it('coche les valeurs courantes', () => {
    const html = render({
      ...DEFAULT_PREFERENCES,
      textSize: 'grand',
      theme: 'sombre',
      statsDisplay: 'barre',
    })
    // Quatre groupes de boutons radio (un choix coché chacun) et la case des
    // étiquettes, seule case cochée par défaut.
    expect(count(html, 'checked=""')).toBe(5)
  })

  it('expose un contrôle par préférence', () => {
    const html = render()
    expect(count(html, 'type="radio"')).toBe(11)
    expect(count(html, 'type="checkbox"')).toBe(4)
  })

  it('reste un menu de préférences : aucune statistique', () => {
    const html = render()
    for (const stat of ['effectifs', 'confiance', 'renseignement', 'Effectifs']) {
      expect(html.includes(stat)).toBe(false)
    }
  })

  it('propose de rétablir les défauts', () => {
    const html = render()
    expect(html.includes('Réinitialiser les préférences')).toBe(true)
    expect(html.includes('role="status"')).toBe(true)
  })

  it('porte les libellés attendus', () => {
    const html = render()
    for (const label of [
      'Taille du texte',
      'Contraste élevé',
      'Réduire les animations',
      "Vitesse de l'horloge",
      'Démarrer en pause',
      'Étiquettes sur la carte',
      'Statistiques',
    ]) {
      expect(html.includes(label.replace("'", '&#x27;'))).toBe(true)
    }
  })
})

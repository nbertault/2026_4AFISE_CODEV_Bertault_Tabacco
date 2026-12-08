import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StatsBar } from './StatsBar'
import type { PlayerStats } from '../game/stats'

/**
 * Rendu statique du composant : il vérifie le markup réellement produit sans
 * navigateur ni DOM, donc sans ajouter de dépendance de test au projet.
 */
function render(stats: PlayerStats): string {
  return renderToStaticMarkup(<StatsBar stats={stats} />)
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('barre de statistiques', () => {
  it('affiche les trois statistiques de départ avec leur valeur', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(count(html, 'class="stats__item"')).toBe(3)
    expect(html).toContain('Effectifs')
    expect(html).toContain('Confiance')
    expect(html).toContain('Renseignement')
    expect(html).toContain('>100<')
    expect(html).toContain('>50<')
    expect(html).toContain('>25<')
  })

  it('écrit le palier en clair, pas seulement en couleur', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(html).toContain('Excellent')
    expect(html).toContain('Solide')
    expect(html).toContain('Moyen')
  })

  it('expose le palier en attribut de données', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(html).toContain('data-level="excellent"')
    expect(html).toContain('data-level="solide"')
    expect(html).toContain('data-level="moyen"')
  })

  it('donne une jauge décorative, masquée aux lecteurs d’écran', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(count(html, 'class="stats__gauge" aria-hidden="true"')).toBe(3)
  })

  it('proportionne chaque jauge à sa valeur', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(html).toContain('width:100%')
    expect(html).toContain('width:50%')
    expect(html).toContain('width:25%')
  })

  it('suit les valeurs qu’on lui donne', () => {
    const html = render({ effectifs: 10, confiance: 60, renseignement: 90 })
    expect(html).toContain('>10<')
    expect(html).toContain('>60<')
    expect(html).toContain('>90<')
    expect(html).toContain('Faible')
    expect(html).toContain('Solide')
    expect(html).toContain('Excellent')
    expect(html).toContain('width:10%')
    expect(html).toContain('width:90%')
  })

  it('borne la largeur de la jauge même sur une valeur aberrante', () => {
    const html = render({ effectifs: 250, confiance: -40, renseignement: 0 })
    expect(html).toContain('width:100%')
    expect(html).toContain('width:0%')
    expect(html).not.toContain('width:250%')
    expect(html).not.toContain('width:-40%')
  })

  it('nomme la région pour les lecteurs d’écran', () => {
    const html = render({ effectifs: 100, confiance: 50, renseignement: 25 })
    expect(html).toContain('aria-label="État du joueur"')
  })
})

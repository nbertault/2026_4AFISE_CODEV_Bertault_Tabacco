import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TensionLevel, Zone } from '../data/zones'
import { ZoneList } from './ZoneList'

function zone(id: number, name: string, tension: TensionLevel): Zone {
  return {
    id,
    label: `${id}e arrondissement`,
    name,
    centroid: [48.86, 2.34],
    surfaceHa: 100,
    tension,
  }
}

const ZONES: Zone[] = [
  zone(1, 'Louvre', 0),
  zone(11, 'Popincourt', 2),
  zone(18, 'Butte-Montmartre', 3),
]

function render(
  zones: Zone[],
  selectedId: number | null = null,
  warningIds: ReadonlySet<number> = new Set<number>(),
): string {
  return renderToStaticMarkup(
    <ZoneList
      zones={zones}
      selectedId={selectedId}
      warningIds={warningIds}
      onSelect={() => undefined}
    />,
  )
}

describe('liste des zones', () => {
  it('rend une ligne cliquable par zone', () => {
    const html = render(ZONES)
    expect(html.split('<button').length - 1).toBe(3)
  })

  it('écrit la tension en toutes lettres, pas seulement en couleur', () => {
    const html = render(ZONES)
    expect(html).toContain('Calme')
    expect(html).toContain('Tension')
    expect(html).toContain('Critique')
  })

  it('expose le niveau pour le style', () => {
    const html = render(ZONES)
    expect(html).toContain('data-level="0"')
    expect(html).toContain('data-level="2"')
    expect(html).toContain('data-level="3"')
  })

  it('marque la zone sélectionnée', () => {
    const html = render(ZONES, 11)
    expect(html).toContain('aria-pressed="true"')
    expect(html.split('aria-pressed="false"').length - 1).toBe(2)
  })

  it('garde le nom de la zone lisible à côté de la tension', () => {
    const html = render(ZONES)
    expect(html).toContain('Popincourt')
    expect(html).toContain('Butte-Montmartre')
  })

  it('n’annonce rien sans zone à prévenir', () => {
    expect(render(ZONES)).not.toContain('Changement imminent')
  })

  it('nomme le changement imminent pour les lecteurs d’écran', () => {
    const html = render(ZONES, null, new Set([11]))
    expect(html.split('Changement imminent').length - 1).toBe(1)
  })

  it('n’annonce que les zones concernées', () => {
    const html = render(ZONES, null, new Set([1, 18]))
    expect(html.split('Changement imminent').length - 1).toBe(2)
  })
})

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { TensionLevel, Zone } from '../data/zones'
import { ZonePanel } from './ZonePanel'

function zone(tension: TensionLevel): Zone {
  return {
    id: 5,
    label: '5e arrondissement',
    name: 'Quartier test',
    centroid: [48.85, 2.35],
    surfaceHa: 100,
    tension,
  }
}

function render(value: Zone | null): string {
  return renderToStaticMarkup(
    <ZonePanel zone={value} onOpenStreet={() => {}} />,
  )
}

describe('panneau de zone', () => {
  it('n’a rien à montrer sans zone', () => {
    const html = render(null)
    expect(html).toContain('Aucune zone')
    expect(html).not.toContain('Descendre dans la rue')
  })

  it('affiche la zone sélectionnée', () => {
    const html = render(zone(2))
    expect(html).toContain('5e arrondissement')
    expect(html).toContain('Quartier test')
  })

  it('n’ouvre pas la rue sur une zone calme', () => {
    const html = render(zone(0))
    expect(html).not.toContain('Descendre dans la rue')
  })

  it('n’offre qu’une seule action dès la tension 2', () => {
    const html = render(zone(2))
    expect(html).toContain('Descendre dans la rue')
    // Le panneau n'a plus de second chemin : l'intervention se vit dans la rue.
    expect(html).not.toContain('Intervenir sur la manifestation')
    expect(html).not.toContain('Part du budget à engager')
  })

  it('garde la rue en tension critique', () => {
    const html = render(zone(3))
    expect(html).toContain('Descendre dans la rue')
    expect(html).not.toContain('Intervenir sur la manifestation')
  })
})
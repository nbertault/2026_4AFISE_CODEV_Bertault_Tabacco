import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { MANIFESTANT_RANKS, manifestantForRank } from './manifestants'
import { SPRITE_IDS, SPRITE_LABELS, spriteBody, spriteSource, type SpriteId } from './sprites'
import { UniteSprite } from './UniteSprite'

const ACCENTS: Readonly<Record<SpriteId, string>> = {
  flashball: '#4C8DBF',
  fumigene: '#E8B33C',
  fusil: '#E4622A',
  isole: '#5FAF4C',
  casseur: '#D6453D',
  echauffeur: '#B84FA8',
}

describe('sprites placeholder 2D', () => {
  it('fournit un SVG 256 × 256 pour les trois policiers et les trois manifestants', () => {
    expect(SPRITE_IDS).toEqual([
      'flashball',
      'fumigene',
      'fusil',
      'isole',
      'casseur',
      'echauffeur',
    ])
    for (const id of SPRITE_IDS) {
      const source = spriteSource(id)
      expect(source).toContain('viewBox="0 0 256 256"')
      expect(source).toContain('width="256"')
      expect(source).toContain('height="256"')
      expect(SPRITE_LABELS[id].length).toBeGreaterThan(3)
    }
  })

  it('empile les calques corps, tete, prop puis fx dans cet ordre', () => {
    for (const id of SPRITE_IDS) {
      const body = spriteBody(id)
      const positions = ['corps', 'tete', 'prop', 'fx'].map((layer) =>
        body.indexOf(`data-layer="${layer}"`),
      )
      expect(positions.every((position) => position >= 0)).toBe(true)
      expect([...positions].sort((a, b) => a - b)).toEqual(positions)
      expect(body).not.toContain('<svg')
      expect(body).not.toContain('</svg>')
    }
  })

  it('respecte le contour et l’accent propre à chaque personnage', () => {
    for (const id of SPRITE_IDS) {
      const source = spriteSource(id)
      expect(source).toContain('stroke="#14161B"')
      expect(source).toContain('stroke-width="3"')
      expect(source).toContain('stroke-linejoin="round"')
      expect(source).toContain('stroke-linecap="square"')
      expect(source).toContain(ACCENTS[id])
    }
  })

  it('ne référence aucune ressource externe', () => {
    for (const id of SPRITE_IDS) {
      const body = spriteBody(id)
      const source = spriteSource(id)
      for (const forbidden of ['href', 'url(', '<image', '@font-face', 'xlink']) {
        expect(body).not.toContain(forbidden)
      }
      expect(source.replace('http://www.w3.org/2000/svg', '')).not.toContain('http')
    }
  })

  it('range les manifestants par rang de file : isole en tête, casseur, echauffeur derrière', () => {
    expect(MANIFESTANT_RANKS).toEqual(['isole', 'casseur', 'echauffeur'])
    expect([0, 1, 2].map(manifestantForRank)).toEqual(['isole', 'casseur', 'echauffeur'])
    expect(manifestantForRank(3)).toBe('isole')
  })
})

describe('UniteSprite', () => {
  it('ancre les pieds sur la case, reste décoratif et injecte le corps du SVG', () => {
    const markup = renderToStaticMarkup(
      createElement(UniteSprite, { id: 'flashball', x: 10, y: 20, size: 5 }),
    )
    expect(markup).toContain('data-sprite="flashball"')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).toContain('translate(7.5 15) scale(0.0195 0.0195)')
    expect(markup).toContain('data-layer="prop"')
    expect(markup).not.toContain('<svg')
  })

  it('retourne le personnage sans déplacer ses pieds', () => {
    const markup = renderToStaticMarkup(
      createElement(UniteSprite, { id: 'isole', x: 10, y: 20, size: 5, flip: true }),
    )
    expect(markup).toContain('translate(12.5 15) scale(-0.0195 0.0195)')
  })

  it('estompe une unité hors d’état', () => {
    const markup = renderToStaticMarkup(
      createElement(UniteSprite, { id: 'fusil', x: 0, y: 0, size: 4, down: true }),
    )
    expect(markup).toContain('data-down="true"')
    expect(markup).toContain('opacity="0.45"')
  })
})

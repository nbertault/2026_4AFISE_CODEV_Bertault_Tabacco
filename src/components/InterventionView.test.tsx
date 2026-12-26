import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { InterventionRecord } from '../game/effects'
import {
  createIntervention,
  startIntervention,
  type InterventionOutcome,
  type InterventionState,
} from '../game/intervention'
import { createInitialState } from '../game/state'
import type { Zone } from '../data/zones'
import { INTERVENTION_COLUMNS, INTERVENTION_ROWS } from '../game/balance'
import { InterventionView } from './InterventionView'

function zone(id = 5): Zone {
  return {
    id,
    label: id === 1 ? '1er arrondissement' : `${id}e arrondissement`,
    name: `Quartier test ${id}`,
    centroid: [48.85, 2.35],
    surfaceHa: 100,
    tension: 2,
  }
}

function share(): { percent: 25; amount: 25 } {
  return { percent: 25, amount: 25 }
}

function placement(): InterventionState {
  return createIntervention(5, 2, share())
}

function running(): InterventionState {
  return startIntervention(placement())
}

function finished(outcome: InterventionOutcome, success: number | null): InterventionState {
  return Object.freeze({
    ...createIntervention(5, 2, share()),
    status: 'termine' as const,
    outcome,
    success,
  })
}

function record(outcome: InterventionOutcome, delta: number): InterventionRecord {
  return Object.freeze({
    tick: 10,
    zoneId: 5,
    announced: true,
    outcome,
    success: outcome === 'controle' ? 0.8 : null,
    confiance: 50 + delta,
    confianceDelta: delta,
    tensionDeltas: Object.freeze({ 5: outcome === 'controle' ? -1 : 1 }),
  })
}

function render(intervention: InterventionState, rec: InterventionRecord | null = null): string {
  return renderToStaticMarkup(
    <InterventionView
      zone={zone()}
      intervention={intervention}
      state={createInitialState()}
      record={rec}
      notice={null}
      onPlace={() => {}}
      onStart={() => {}}
      onTick={() => {}}
      onAbandon={() => {}}
      onClose={() => {}}
    />,
  )
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('vue d’intervention — phase de placement', () => {
  it('annonce la phase, la zone et la part engagée', () => {
    const html = render(placement())
    expect(html).toContain('Placement')
    expect(html).toContain('5e arrondissement')
    expect(html).toContain('Quartier test 5')
    expect(html).toContain('25\u00a0%')
    expect(html).toContain('25\u00a0€')
  })

  it('propose les trois unités et la commande de lancement', () => {
    const html = render(placement())
    expect(html).toContain('Policier flashball')
    expect(html).toContain('Policier fumigène')
    expect(html).toContain('Policier fusil')
    expect(html).toContain('Lancer l’intervention')
    expect(html).toContain('Abandonner')
  })

  it('dessine le quadrillage complet, défendu à droite', () => {
    const html = render(placement())
    expect(count(html, 'class="intervention-cell"')).toBe(INTERVENTION_ROWS * INTERVENTION_COLUMNS)
    expect(html).toContain('File 1')
    expect(html).toContain('File 3')
    expect(html).toContain('Zone à défendre')
    expect(html).toContain('Zone de placement')
    expect(html).toContain('Approche de la foule')
  })

  it('ne montre ni progression de la foule ni pas interne avant le démarrage', () => {
    // Le temps interne n'est jamais rendu, et la foule ne « progresse » pas
    // encore : le déroulement n'est annoncé qu'une fois lancé.
    const html = render(placement())
    expect(html).not.toContain('La foule progresse')
    expect(html).not.toContain('aria-valuenow')
  })
})

describe('vue d’intervention — phase de déroulement', () => {
  it('décrit la progression et garde l’abandon', () => {
    const html = render(running())
    expect(html).toContain('Intervention en cours')
    expect(html).toContain('gelé')
    expect(html).toContain('Abandonner')
    expect(html).not.toContain('Lancer l’intervention')
  })
})

describe('vue d’intervention — bilan', () => {
  it('écrit l’issue, le taux de réussite et la confiance', () => {
    const html = render(finished('controle', 0.8), record('controle', 12))
    expect(html).toContain('Manifestation contenue')
    expect(html).toContain('80\u00a0%')
    expect(html).toContain('+12')
    expect(html).toContain('Retour à la carte')
    expect(html).not.toContain('Abandonner')
  })

  it('rend le taux de réussite muet hors contrôle', () => {
    const html = render(finished('position', null), record('position', -10))
    expect(html).toContain('La foule a atteint la zone à défendre')
    expect(html).toContain('-10')
    expect(html).not.toContain('Taux de réussite')
  })
})
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { Zone } from '../data/zones'
import {
  DEFENSE_COLUMN,
  INTERVENTION_COLUMNS,
  INTERVENTION_ROWS,
} from '../game/balance'
import type { InterventionRecord } from '../game/effects'
import {
  createIntervention,
  placeUnit,
  startIntervention,
  type InterventionOutcome,
  type InterventionState,
} from '../game/intervention'
import { createInitialState } from '../game/state'
import { StreetView } from './StreetView'

type StreetViewProps = React.ComponentProps<typeof StreetView>

function zone(): Zone {
  return {
    id: 5,
    label: '5e arrondissement',
    name: 'Quartier test 5',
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

function finished(
  outcome: InterventionOutcome,
  success: number | null,
): InterventionState {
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

function render(overrides: Partial<StreetViewProps> = {}): string {
  return renderToStaticMarkup(
    <StreetView
      zone={zone()}
      budget={{ total: 100, remaining: 100 }}
      intervention={null}
      state={createInitialState()}
      record={null}
      notice={null}
      onIntervene={() => {}}
      onPlace={() => {}}
      onStart={() => {}}
      onTick={() => {}}
      onAbandon={() => {}}
      onClose={() => {}}
      {...overrides}
    />,
  )
}

function count(html: string, needle: string): number {
  return html.split(needle).length - 1
}

describe('vue de rue — hors intervention', () => {
  it('propose la part du budget sans rien débiter', () => {
    const html = render()
    expect(html).toContain('Part du budget à engager')
    expect(count(html, 'budget-share__option')).toBe(5)
    expect(html).not.toContain('Crédits de la part engagée')
    expect(html).not.toContain('Lancer l’intervention')
  })

  it('dessine le décor de la rue sans quadrillage', () => {
    const html = render()
    expect(html).not.toContain('street-scene__cell')
    expect(html).not.toContain('Quadrillage')
  })
})

describe('vue de rue — phase de placement', () => {
  it('annonce la phase, les crédits et la part engagée', () => {
    const html = render({ intervention: placement() })
    expect(html).toContain('Placement')
    expect(html).toContain('Crédits de la part engagée')
    expect(html).toContain('25\u00a0€')
    expect(html).toContain('Part engagée : 25\u00a0€ (25\u00a0%)')
  })

  it('propose les trois unités et la commande de lancement', () => {
    const html = render({ intervention: placement() })
    expect(html).toContain('Policier flashball')
    expect(html).toContain('Policier fumigène')
    expect(html).toContain('Policier fusil')
    expect(html).toContain('Lancer l’intervention')
    expect(html).toContain('Abandonner')
    expect(html).toContain('Approche de la foule')
    expect(html).toContain('Zone de placement')
    expect(html).toContain('Zone à défendre')
  })

  it('pose le quadrillage complet sur la rue, défendu à droite', () => {
    const html = render({ intervention: placement() })
    // L'aiguille ferme la classe : le groupe porteur, `street-scene__cells`,
    // ne doit pas être compté comme une case.
    expect(count(html, 'class="street-scene__cell"')).toBe(
      INTERVENTION_ROWS * INTERVENTION_COLUMNS,
    )
    // L'apostrophe du libellé est échappée en `&#x27;` par le rendu statique :
    // l'assertion prend un passage sans apostrophe.
    expect(html).toContain(`${INTERVENTION_ROWS} files, ${INTERVENTION_COLUMNS} colonnes`)
    // Sans unité choisie, les cases de placement sont atteignables mais
    // annoncées indisponibles : le lecteur d'écran lit pourquoi.
    expect(count(html, 'role="button"')).toBe(
      (DEFENSE_COLUMN - 2) * INTERVENTION_ROWS,
    )
    expect(count(html, 'aria-disabled="true"')).toBe(
      (DEFENSE_COLUMN - 2) * INTERVENTION_ROWS,
    )
    // Chaque case opérable porte sa géométrie projetée : une case sans
    // tracé serait invisible à la souris comme à l'œil.
    const withGeometry = html.match(/data-placeable="true"[^>]*\sd="M[^"]*"/g)
    expect(withGeometry).toHaveLength((DEFENSE_COLUMN - 2) * INTERVENTION_ROWS)
  })

  it('affiche les 9 manifestants et les 5 policiers du dispositif', () => {
    const html = render({ intervention: placement() })
    expect(count(html, 'data-kind="crowd"')).toBe(9)
    expect(count(html, 'data-kind="unit"')).toBe(5)
    expect(count(html, 'data-reserve="true"')).toBe(5)
    expect(html).toContain('data-sprite="isole"')
    expect(html).toContain('data-sprite="casseur"')
    expect(html).toContain('data-sprite="echauffeur"')
    expect(html).toContain('data-sprite="flashball"')
    expect(html).toContain('data-sprite="fumigene"')
    expect(html).toContain('data-sprite="fusil"')
  })

  it('sort l’unité posée de la réserve et garde les cinq policiers', () => {
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 0, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const html = render({ intervention: opened.intervention })
    expect(count(html, 'data-kind="unit"')).toBe(5)
    expect(count(html, 'data-reserve="true"')).toBe(4)
    expect(count(html, 'data-reserve="false"')).toBe(1)
  })

  it('détaille une case tenue par une unité posée', () => {
    const opened = placeUnit(createInitialState(), placement(), 'flashball', 0, 2)
    if (!opened.ok) {
      throw new Error('placement refusé')
    }
    const html = render({ intervention: opened.intervention })
    expect(html).toContain('Policier flashball, 100 points de vie')
    // La part a payé l'unité : 25 - 3.
    expect(html).toContain('22\u00a0€')
  })
})

describe('vue de rue — phase de déroulement', () => {
  it('décrit la progression, les files et garde l’abandon', () => {
    const html = render({ intervention: running() })
    expect(html).toContain('Intervention en cours')
    expect(html).toContain('La foule progresse')
    expect(html).toContain('gelé')
    expect(html).toContain('File 1')
    expect(html).toContain('File 3')
    expect(html).toContain('Abandonner')
    expect(html).not.toContain('Lancer l’intervention')
    // Plus de case opérable hors placement.
    expect(html).not.toContain('role="button"')
  })
})

describe('vue de rue — bilan', () => {
  it('écrit l’issue, le taux de réussite et la confiance', () => {
    const html = render({
      intervention: finished('controle', 0.8),
      record: record('controle', 12),
    })
    expect(html).toContain('Manifestation contenue')
    expect(html).toContain('80\u00a0%')
    expect(html).toContain('+12')
    expect(html).toContain('Retour à la carte')
    expect(html).not.toContain('Abandonner')
  })

  it('rend le taux de réussite muet hors contrôle', () => {
    const html = render({
      intervention: finished('position', null),
      record: record('position', -10),
    })
    expect(html).toContain('La foule a atteint la zone à défendre')
    expect(html).toContain('-10')
    expect(html).not.toContain('Taux de réussite')
  })
})

describe('vue de rue — refus et notices', () => {
  it('relit un refus d’ouverture dans le panneau latéral', () => {
    const html = render({
      notice: 'Zone retombée : la manifestation est finie, rien à contenir.',
    })
    expect(html).toContain('role="status"')
    expect(html).toContain('Zone retombée')
  })
})
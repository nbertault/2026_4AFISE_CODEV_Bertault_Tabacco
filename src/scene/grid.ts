/**
 * Quadrillage d'intervention posé sur la rue.
 *
 * Le quadrillage de jeu (`src/game/` : 3 files × 5 colonnes) projeté au sol de
 * la vue de rue 3D : la foule approche le long de la rue (x faibles), les
 * unités se placent dans les colonnes centrales et la zone à défendre tient le
 * bout le plus loin (x grands). C'est le même sens de lecture que la règle :
 * approche → placement → défense, de gauche à droite à l'écran.
 *
 * Géométrie pure, en mètres, dans le repère de la rue : une même scène produit
 * toujours le même quadrillage. Seule la projection écran dépend de la caméra.
 * Le quadrillage occupe toute la chaussée (entre trottoirs) sur toute la
 * longueur de la rue : ni mesure fixe, ni zone magique — les colonnes se
 * répartissent la rue et les files se répartissent sa largeur.
 */

import {
  DEFENSE_COLUMN,
  INTERVENTION_COLUMNS,
  INTERVENTION_ROWS,
  PLACEMENT_MIN_COLUMN,
} from '../game/balance'
import { isPlacementCell } from '../game/intervention'
import { pathFrom, project, type Camera, type Vec2 } from './projection'
import type { StreetScene } from './street'

/** Zone de lecture d'une colonne : approche de la foule, placement ou défense. */
export type GridZone = 'approche' | 'placement' | 'defense'

export interface GridCell {
  readonly row: number
  readonly col: number
  /** Rectangle au sol, en mètres : x le long de la rue, y en traverse. */
  readonly x0: number
  readonly x1: number
  readonly y0: number
  readonly y1: number
  readonly zone: GridZone
  /** Vrai si une unité peut y être posée pendant la phase de placement. */
  readonly placeable: boolean
}

export interface InterventionGrid {
  readonly cells: readonly GridCell[]
  readonly rows: number
  readonly columns: number
  /** Longueur d'une colonne, en mètres. */
  readonly columnWidth: number
  /** Largeur d'une file, en mètres. */
  readonly rowHeight: number
}

export interface ProjectedGridCell {
  readonly row: number
  readonly col: number
  readonly zone: GridZone
  readonly placeable: boolean
  /** Polygone projeté de la case, en coordonnées écran. */
  readonly path: string
  /** Centre projeté : ancre les jetons d'unités et de foule. */
  readonly center: Vec2
}

/** Zone de lecture d'une colonne, dans l'ordre de la règle. */
export function zoneOfColumn(col: number): GridZone {
  if (col < PLACEMENT_MIN_COLUMN) {
    return 'approche'
  }
  if (col >= DEFENSE_COLUMN) {
    return 'defense'
  }
  return 'placement'
}

/**
 * Pose le quadrillage de jeu au sol de la rue.
 *
 * Les colonnes se répartissent la longueur de la rue, les files sa largeur :
 * la zone à défendre occupe le dernier cinquième, l'approche les deux
 * premiers. Déterministe — la scène dont il dépend l'est déjà.
 */
export function buildInterventionGrid(scene: StreetScene): InterventionGrid {
  const halfWidth = scene.streetWidth / 2
  const columnWidth = scene.length / INTERVENTION_COLUMNS
  const rowHeight = scene.streetWidth / INTERVENTION_ROWS

  const cells: GridCell[] = []
  for (let row = 0; row < INTERVENTION_ROWS; row += 1) {
    for (let col = 0; col < INTERVENTION_COLUMNS; col += 1) {
      const y0 = -halfWidth + row * rowHeight
      cells.push(
        Object.freeze({
          row,
          col,
          x0: col * columnWidth,
          x1: (col + 1) * columnWidth,
          y0,
          y1: y0 + rowHeight,
          zone: zoneOfColumn(col),
          placeable: isPlacementCell(row, col),
        }),
      )
    }
  }

  return Object.freeze({
    cells: Object.freeze(cells),
    rows: INTERVENTION_ROWS,
    columns: INTERVENTION_COLUMNS,
    columnWidth,
    rowHeight,
  })
}

/**
 * Projette chaque case à l'écran pour la caméra donnée.
 *
 * Le centre est le milieu de la diagonale projetée : la projection étant
 * affine sur un plan, c'est exactement le centre projeté de la case.
 */
export function projectGrid(
  grid: InterventionGrid,
  camera: Camera,
): ProjectedGridCell[] {
  return grid.cells.map((cell) => {
    const corners = [
      project({ x: cell.x0, y: cell.y0, z: 0 }, camera),
      project({ x: cell.x1, y: cell.y0, z: 0 }, camera),
      project({ x: cell.x1, y: cell.y1, z: 0 }, camera),
      project({ x: cell.x0, y: cell.y1, z: 0 }, camera),
    ]
    const first = corners[0] as Vec2
    const third = corners[2] as Vec2
    return Object.freeze({
      row: cell.row,
      col: cell.col,
      zone: cell.zone,
      placeable: cell.placeable,
      path: pathFrom(corners),
      center: {
        x: (first.x + third.x) / 2,
        y: (first.y + third.y) / 2,
      },
    })
  })
}
import { useMemo } from 'react'
import type { InterventionState } from '../game/intervention'
import { unitDefinition, type UnitId } from '../game/units'
import { projectGrid, type InterventionGrid } from './grid'
import type { Camera } from './projection'
import { renderScene } from './render'
import type { StreetScene as Scene } from './street'
import { UniteSprite } from './UniteSprite'

/**
 * Couche d'intervention posée sur le diorama : le quadrillage projeté au sol,
 * les cases de placement opérables au clavier et la sélection courante.
 */
export interface StreetSceneOverlay {
  grid: InterventionGrid
  intervention: InterventionState
  selectedUnit: UnitId | null
  /** Vrai quand la case sélectionnée peut être posée (crédits, effectifs, PV). */
  canPlace: boolean
  onPlace: (row: number, col: number) => void
}

interface StreetSceneProps {
  scene: Scene
  yaw: number
  elevation: number
  label: string
  /** Intervention dont on dessine unités et foule ; `null` hors intervention. */
  intervention?: InterventionState | null
  /** Quadrillage et cases cliquables ; `null` hors intervention ouverte. */
  overlay?: StreetSceneOverlay | null
}

/**
 * Diorama SVG : aucune dépendance, aucun WebGL, un seul passage de rendu
 * déterministe par changement de caméra.
 *
 * La couche d'intervention se dessine au-dessus du brouillard : quadrillage,
 * puis jetons (unités, foule), pour que la partie se lise avant le décor.
 */
export function StreetScene({
  scene,
  yaw,
  elevation,
  label,
  intervention = null,
  overlay = null,
}: StreetSceneProps) {
  const render = useMemo(() => {
    const camera: Camera = { yaw, elevation }
    return renderScene(scene, camera, intervention)
  }, [scene, yaw, elevation, intervention])

  const cells = useMemo(() => {
    if (overlay === null) {
      return []
    }
    const camera: Camera = { yaw, elevation }
    return projectGrid(overlay.grid, camera)
  }, [overlay, yaw, elevation])

  const actors = useMemo(
    () => [...render.actors].sort((a, b) => a.center.y - b.center.y),
    [render.actors],
  )

  const [viewX, viewY, viewWidth, viewHeight] = render.viewBox.split(' ').map(Number)

  return (
    <svg
      className="street-scene"
      viewBox={render.viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label}
    >
      <defs>
        <linearGradient id="street-fog" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#070a0e" stopOpacity="0.92" />
          <stop offset="0%" stopColor="#070a0e" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g>
        {render.ground.map((face) => (
          <path key={face.key} d={face.d} fill={face.fill} opacity={face.opacity} />
        ))}
      </g>

      {render.buildings.map((building) => (
        <g key={building.key}>
          {building.faces.map((face) => (
            <path
              key={face.key}
              d={face.d}
              fill={face.fill}
              opacity={face.opacity}
              transform={face.transform}
              stroke={face.stroke}
              strokeWidth={face.strokeWidth}
            />
          ))}
        </g>
      ))}

      <rect
        x={viewX}
        y={viewY - viewHeight * 0.25}
        width={viewWidth}
        height={viewHeight * 0.7}
        fill="url(#street-fog)"
      />

      {overlay !== null ? (
        <g
          className="street-scene__cells"
          role="group"
          aria-label={`Quadrillage d'intervention : ${overlay.grid.rows} files, ${overlay.grid.columns} colonnes. La foule approche par la gauche, la zone à défendre est à droite.`}
        >
          {cells.map((cell) => {
            const isCrowd = overlay.intervention.lanes[cell.row]?.column === cell.col
            const interactive =
              overlay.intervention.status === 'placement' && cell.placeable

            if (!interactive) {
              return (
                <path
                  key={`${cell.row}-${cell.col}`}
                  className="street-scene__cell"
                  data-zone={cell.zone}
                  data-placeable={cell.placeable ? 'true' : 'false'}
                  data-crowd={isCrowd ? 'true' : 'false'}
                  d={cell.path}
                  aria-hidden="true"
                />
              )
            }

            const unit = overlay.intervention.units.find(
              (candidate) => candidate.row === cell.row && candidate.col === cell.col,
            )
            const description = unit
              ? `${unitDefinition(unit.unitId).label}, ${unit.hp} points de vie`
              : cell.zone === 'defense'
                ? 'zone à défendre'
                : 'case libre'

            return (
              <path
                key={`${cell.row}-${cell.col}`}
                className="street-scene__cell"
                data-zone={cell.zone}
                data-placeable="true"
                data-crowd={isCrowd ? 'true' : 'false'}
                d={cell.path}
                // `aria-disabled` plutôt que l'attribut `disabled`, qui retirerait
                // la case de l'ordre de tabulation : elle reste atteinte et son
                // aide est annoncée.
                role="button"
                tabIndex={0}
                aria-disabled={overlay.canPlace ? undefined : 'true'}
                aria-label={`File ${cell.row + 1}, colonne ${cell.col + 1}, ${description}. ${
                  overlay.canPlace && overlay.selectedUnit !== null
                    ? `Poser ${unitDefinition(overlay.selectedUnit).label}.`
                    : 'Choisissez une unité d’abord.'
                }`}
                onPointerDown={(event) => {
                  // Un appui sur une case ne lance pas la rotation de la vue.
                  event.stopPropagation()
                }}
                onClick={() => {
                  if (overlay.canPlace && overlay.selectedUnit !== null) {
                    overlay.onPlace(cell.row, cell.col)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    if (overlay.canPlace && overlay.selectedUnit !== null) {
                      overlay.onPlace(cell.row, cell.col)
                    }
                  }
                }}
              />
            )
          })}
        </g>
      ) : null}

      {/* Personnages de l'intervention, au-dessus du quadrillage : le
          dispositif policier complet (posé sur sa case ou en réserve dans la
          zone à défendre) et trois manifestants par file. Le losange sombre au
          sol ancre les pieds, la barre de vie flotte au-dessus de la tête. */}
      {actors.map((actor) => (
        <g
          key={actor.key}
          data-kind={actor.kind}
          data-sprite={actor.spriteId}
          data-down={actor.down ? 'true' : 'false'}
          data-reserve={
            actor.kind === 'unit' ? (actor.reserve ? 'true' : 'false') : undefined
          }
        >
          <path d={actor.path} fill="#05090d" opacity={0.42} />
          <UniteSprite
            id={actor.spriteId}
            x={actor.center.x}
            y={actor.center.y}
            size={actor.spriteSize}
            flip={actor.flip}
            down={actor.down}
          />
          {actor.kind === 'unit' && actor.hpRatio !== undefined ? (
            <g
              className="street-scene__hp"
              transform={`translate(${round2(actor.center.x)} ${round2(
                actor.center.y - actor.spriteSize - 0.9,
              )})`}
            >
              <rect className="street-scene__hp-bg" x={-1.7} y={0} width={3.4} height={0.55} />
              <rect
                className="street-scene__hp-fill"
                x={-1.7}
                y={0}
                width={3.4 * actor.hpRatio}
                height={0.55}
              />
            </g>
          ) : null}
        </g>
      ))}
    </svg>
  )
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}
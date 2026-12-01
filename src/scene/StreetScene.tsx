import { useMemo } from 'react'
import type { Camera } from './projection'
import { renderScene } from './render'
import type { StreetScene as Scene } from './street'

interface StreetSceneProps {
  scene: Scene
  yaw: number
  elevation: number
  label: string
}

/**
 * Diorama SVG : aucune dépendance, aucun WebGL, un seul passage de rendu
 * déterministe par changement de caméra.
 */
export function StreetScene({ scene, yaw, elevation, label }: StreetSceneProps) {
  const render = useMemo(() => {
    const camera: Camera = { yaw, elevation }
    return renderScene(scene, camera)
  }, [scene, yaw, elevation])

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
          <stop offset="100%" stopColor="#070a0e" stopOpacity="0" />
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
    </svg>
  )
}

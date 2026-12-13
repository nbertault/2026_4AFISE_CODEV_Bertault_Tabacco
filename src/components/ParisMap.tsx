import { useCallback, useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  ordinalArrondissement,
  type MapData,
  type TensionLevel,
  type Zone,
} from '../data/zones'

const MIN_ZOOM = 10
const MAX_ZOOM = 16

/** Une teinte par niveau de tension : la carte doit refléter l'état des zones. */
const LEVEL_STYLE: Record<TensionLevel, { stroke: string; fill: string; hover: string }> = {
  0: { stroke: '#2e4a5c', fill: '#13202b', hover: '#4e7f96' },
  1: { stroke: '#3a7d5c', fill: '#122219', hover: '#4f9d75' },
  2: { stroke: '#c98a2b', fill: '#2a2318', hover: '#e0a63f' },
  3: { stroke: '#b34747', fill: '#2c191b', hover: '#d45d5d' },
}

const SELECTED_COLOUR = '#f0b429'

function styleFor(level: TensionLevel, selected: boolean): L.PathOptions {
  const palette = LEVEL_STYLE[level]
  if (selected) {
    return {
      color: SELECTED_COLOUR,
      weight: 2.6,
      fillColor: palette.fill,
      fillOpacity: 1,
    }
  }
  return {
    color: palette.stroke,
    weight: level >= 2 ? 1.8 : 1.2,
    fillColor: palette.fill,
    fillOpacity: 0.92,
  }
}

function hoverStyleFor(level: TensionLevel): L.PathOptions {
  return {
    color: LEVEL_STYLE[level].hover,
    weight: 2,
    fillColor: LEVEL_STYLE[level].fill,
    fillOpacity: 1,
  }
}

/**
 * Les arrondissements 1 à 4 sont trop petits pour porter une étiquette complète
 * lisible : on n'y affiche que le numéro (le nom reste dans le panneau).
 */
const MIN_SURFACE_FOR_NAME_HA = 200

/**
 * Léger décalage des numéros 1 à 4 pour éviter l'empilement au centre de Paris.
 */
const LABEL_OFFSETS: Record<number, [number, number]> = {
  1: [-30, 14],
  2: [18, -16],
  3: [28, 10],
  4: [8, 24],
}

interface ParisMapProps {
  data: MapData
  selectedId: number | null
  tensionByZone: Record<number, TensionLevel>
  /** Zones dont le prochain changement est annoncé par le renseignement. */
  warningZones: ReadonlySet<number>
  onSelect: (id: number) => void
  onOpenStreet: (id: number) => void
}

export function ParisMap({
  data,
  selectedId,
  tensionByZone,
  warningZones,
  onSelect,
  onOpenStreet,
}: ParisMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layersRef = useRef(new Map<number, L.Path>())
  const selectedRef = useRef<number | null>(null)
  const levelsRef = useRef<Record<number, TensionLevel>>(tensionByZone)
  const warningsRef = useRef<ReadonlySet<number>>(warningZones)
  const onSelectRef = useRef(onSelect)
  const onOpenStreetRef = useRef(onOpenStreet)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    onOpenStreetRef.current = onOpenStreet
  }, [onOpenStreet])

  const applyStyles = useCallback(() => {
    layersRef.current.forEach((layer, id) => {
      const level = levelsRef.current[id] ?? 0
      layer.setStyle(styleFor(level, selectedRef.current === id))
      // L'avertissement vit dans une classe CSS : l'animation ne coûte aucun
      // rendu React, et Leaflet n'a pas à redessiner le chemin à chaque battement.
      layer.getElement()?.classList.toggle('zone-warning', warningsRef.current.has(id))
    })
    if (selectedRef.current !== null) {
      layersRef.current.get(selectedRef.current)?.bringToFront()
    }
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }

    const map = L.map(container, {
      zoomControl: true,
      attributionControl: true,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      zoomSnap: 0.25,
      maxBoundsViscosity: 0.9,
      // Le double-clic ouvre la vue de rue : il ne doit pas zoomer la carte.
      doubleClickZoom: false,
    })
    mapRef.current = map

    map.attributionControl.setPrefix(false)
    map.attributionControl.addAttribution('Données : Ville de Paris — ODbL')

    const layers = layersRef.current
    layers.clear()

    const geoLayer = L.geoJSON(data.collection as unknown as GeoJSON.FeatureCollection, {
      style: () => ({ ...styleFor(0, false) }),
      onEachFeature: (feature, layer) => {
        const id = (feature.properties as { c_ar: number }).c_ar
        const zone = data.zones.find((candidate: Zone) => candidate.id === id)
        if (!zone) {
          return
        }

        layers.set(id, layer as L.Path)

        const labelOffset = LABEL_OFFSETS[zone.id]
        const showName = zone.surfaceHa >= MIN_SURFACE_FOR_NAME_HA

        layer.bindTooltip(
          `<span class="zone-label__num">${ordinalArrondissement(zone.id)}</span>` +
            (showName ? `<span class="zone-label__name">${zone.name}</span>` : ''),
          {
            permanent: true,
            direction: 'center',
            className: 'zone-label',
            opacity: 1,
            ...(labelOffset ? { offset: L.point(labelOffset[0], labelOffset[1]) } : {}),
          },
        )

        const path = layer as L.Path
        path.on('mouseover', () => {
          if (selectedRef.current !== id) {
            path.setStyle(hoverStyleFor(levelsRef.current[id] ?? 0))
            path.bringToFront()
          }
        })
        path.on('mouseout', () => {
          path.setStyle(
            styleFor(levelsRef.current[id] ?? 0, selectedRef.current === id),
          )
        })
        path.on('click', () => {
          onSelectRef.current(id)
        })
        path.on('dblclick', (event) => {
          L.DomEvent.stop(event)
          onOpenStreetRef.current(id)
        })
      },
    })

    geoLayer.addTo(map)
    applyStyles()

    const bounds = geoLayer.getBounds()
    map.fitBounds(bounds, { padding: [28, 28] })
    map.setMaxBounds(bounds.pad(0.2))

    // Au premier montage, le conteneur n'a pas encore sa taille définitive : on
    // recadre une seule fois après stabilisation, puis on laisse l'utilisateur
    // libre de zoomer sans que la carte se recadre sous ses doigts.
    let settled = false
    const observer = new ResizeObserver(() => {
      map.invalidateSize()
      if (!settled) {
        settled = true
        map.fitBounds(bounds, { padding: [28, 28] })
      }
    })
    observer.observe(container)

    return () => {
      observer.disconnect()
      map.remove()
      mapRef.current = null
      layers.clear()
    }
  }, [data, applyStyles])

  useEffect(() => {
    levelsRef.current = tensionByZone
    applyStyles()
  }, [tensionByZone, applyStyles])

  useEffect(() => {
    warningsRef.current = warningZones
    applyStyles()
  }, [warningZones, applyStyles])

  useEffect(() => {
    selectedRef.current = selectedId
    applyStyles()
  }, [selectedId, applyStyles])

  return (
    <div
      ref={containerRef}
      className="map"
      role="application"
      aria-label="Carte des 20 arrondissements de Paris. Sélectionnez une zone avec la liste à droite, double-cliquez sur une zone en tension pour descendre dans la rue."
    />
  )
}

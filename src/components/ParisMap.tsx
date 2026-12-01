import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { ordinalArrondissement, type MapData, type Zone } from '../data/zones'

const MIN_ZOOM = 10
const MAX_ZOOM = 16

const STYLE_BASE: L.PathOptions = {
  color: '#2e4a5c',
  weight: 1.2,
  fillColor: '#13202b',
  fillOpacity: 0.92,
}

const STYLE_HOVER: L.PathOptions = {
  color: '#4e7f96',
  weight: 2,
  fillColor: '#1b2f3d',
  fillOpacity: 1,
}

const STYLE_SELECTED: L.PathOptions = {
  color: '#f0b429',
  weight: 2.6,
  fillColor: '#1f3543',
  fillOpacity: 1,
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
  onSelect: (id: number) => void
}

export function ParisMap({ data, selectedId, onSelect }: ParisMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layersRef = useRef(new Map<number, L.Path>())
  const selectedRef = useRef<number | null>(null)
  const onSelectRef = useRef(onSelect)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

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
    })
    mapRef.current = map

    map.attributionControl.setPrefix(false)
    map.attributionControl.addAttribution('Données : Ville de Paris — ODbL')

    const layers = layersRef.current
    layers.clear()

    const geoLayer = L.geoJSON(data.collection as unknown as GeoJSON.FeatureCollection, {
      style: () => ({ ...STYLE_BASE }),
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
            path.setStyle(STYLE_HOVER)
            path.bringToFront()
          }
        })
        path.on('mouseout', () => {
          path.setStyle(selectedRef.current === id ? STYLE_SELECTED : STYLE_BASE)
        })
        path.on('click', () => {
          onSelectRef.current(id)
        })
      },
    })

    geoLayer.addTo(map)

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
  }, [data])

  useEffect(() => {
    selectedRef.current = selectedId
    layersRef.current.forEach((layer, id) => {
      if (id === selectedId) {
        layer.setStyle(STYLE_SELECTED)
        layer.bringToFront()
      } else {
        layer.setStyle(STYLE_BASE)
      }
    })
  }, [selectedId])

  return (
    <div
      ref={containerRef}
      className="map"
      role="application"
      aria-label="Carte des 20 arrondissements de Paris. Sélectionnez une zone avec la liste à droite."
    />
  )
}

#!/usr/bin/env node
// Récupère les arrondissements de Paris depuis opendata.paris.fr et écrit
// src/data/arrondissements.geojson.
//
// Ce script est le SEUL point de contact réseau du projet : il tourne en
// développement. L'application livrée lit le fichier versionné et fonctionne
// hors ligne.
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SOURCE =
  'https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/arrondissements/exports/geojson'

const OUT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../src/data/arrondissements.geojson',
)

const KEPT_FIELDS = ['c_ar', 'l_ar', 'l_aroff', 'surface', 'geom_x_y']

const response = await fetch(SOURCE)
if (!response.ok) {
  throw new Error(`OpenData Paris a répondu ${response.status} ${response.statusText}`)
}

const raw = await response.json()
if (!Array.isArray(raw.features) || raw.features.length === 0) {
  throw new Error('Réponse inattendue : aucune feature reçue')
}

const features = raw.features
  .map((feature) => {
    const properties = {}
    for (const field of KEPT_FIELDS) {
      properties[field] = feature.properties[field]
    }
    return {
      type: 'Feature',
      geometry: feature.geometry,
      properties,
    }
  })
  .sort((a, b) => a.properties.c_ar - b.properties.c_ar)

const numbers = features.map((f) => f.properties.c_ar)
const expected = Array.from({ length: 20 }, (_, i) => i + 1)
if (numbers.join(',') !== expected.join(',')) {
  throw new Error(`Arrondissements manquants ou en double : ${numbers.join(',')}`)
}

await mkdir(dirname(OUT), { recursive: true })
await writeFile(OUT, `${JSON.stringify({ type: 'FeatureCollection', features })}\n`, 'utf8')

const bytes = Buffer.byteLength(await (await import('node:fs/promises')).readFile(OUT))
console.log(`${features.length} arrondissements écrits dans ${OUT} (${Math.round(bytes / 1024)} Ko)`)

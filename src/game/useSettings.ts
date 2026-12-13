import { useCallback, useEffect, useState } from 'react'
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  parsePreferences,
  serializePreferences,
  type Preferences,
} from './preferences'

export interface SettingsHandle {
  /** Le panneau est-il ouvert ? Cet état n'est pas persisté. */
  open: boolean
  preferences: Preferences
  openPanel: () => void
  closePanel: () => void
  togglePanel: () => void
  setPreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  resetPreferences: () => void
}

/**
 * `localStorage` peut être absent (rendu sans navigateur) ou refuser l'écriture
 * (mode privé, quota). Dans les deux cas la partie continue avec les valeurs en
 * mémoire : une préférence n'est pas une condition de démarrage.
 */
function readStored(): Preferences {
  try {
    if (typeof window === 'undefined') {
      return { ...DEFAULT_PREFERENCES }
    }
    return parsePreferences(window.localStorage.getItem(PREFERENCES_STORAGE_KEY))
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

function writeStored(preferences: Preferences): void {
  try {
    if (typeof window === 'undefined') {
      return
    }
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, serializePreferences(preferences))
  } catch {
    // Stockage plein ou interdit : on garde les valeurs en mémoire, sans bruit.
  }
}

/**
 * Porte l'état du panneau et les préférences hors du JSX.
 *
 * Le hook ne contient aucune règle de jeu : il lit, écrit et expose des valeurs.
 * Les effets (classe sur la racine, rythme de l'horloge) vivent ailleurs.
 */
export function useSettings(): SettingsHandle {
  const [open, setOpen] = useState(false)
  const [preferences, setPreferences] = useState<Preferences>(readStored)

  useEffect(() => {
    writeStored(preferences)
  }, [preferences])

  const openPanel = useCallback(() => setOpen(true), [])
  const closePanel = useCallback(() => setOpen(false), [])
  const togglePanel = useCallback(() => setOpen((value) => !value), [])

  const setPreference = useCallback(
    <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
      setPreferences((current) => ({ ...current, [key]: value }))
    },
    [],
  )

  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES })
  }, [])

  return {
    open,
    preferences,
    openPanel,
    closePanel,
    togglePanel,
    setPreference,
    resetPreferences,
  }
}

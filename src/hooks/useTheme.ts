import { useCallback, useEffect, useState } from 'react'

export type Theme = 'light' | 'dark'
export type ThemePreference = Theme | 'system'

const THEME_STORAGE_KEY = 'ticky-theme'

function getSystemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readThemePreference(): ThemePreference {
  try {
    const preference = localStorage.getItem(THEME_STORAGE_KEY)
    if (preference === 'light' || preference === 'dark' || preference === 'system') {
      return preference
    }
  } catch {
    // Use the system preference when storage is unavailable.
  }
  return 'system'
}

function applyTheme(preference: ThemePreference) {
  const theme = preference === 'system' ? getSystemTheme() : preference
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
}

export function useTheme() {
  const [preference, setPreference] = useState<ThemePreference>(readThemePreference)

  useEffect(() => {
    applyTheme(preference)
    if (preference !== 'system') return

    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => applyTheme('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [preference])

  useEffect(() => {
    const handlePreferenceChange = (event: Event) => {
      const nextPreference = (event as CustomEvent<ThemePreference>).detail
      setPreference(nextPreference)
    }
    window.addEventListener('ticky-theme-change', handlePreferenceChange)
    return () => window.removeEventListener('ticky-theme-change', handlePreferenceChange)
  }, [])

  const setTheme = useCallback((nextPreference: ThemePreference) => {
    applyTheme(nextPreference)
    setPreference(nextPreference)

    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextPreference)
    } catch {
      // The theme still changes for this session when storage is unavailable.
    }

    window.dispatchEvent(new CustomEvent('ticky-theme-change', { detail: nextPreference }))
  }, [])

  return { theme: preference, setTheme }
}

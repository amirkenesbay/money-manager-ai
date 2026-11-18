import type { AppTheme } from '../api/types'
import { strings } from '../strings'

export type Theme = 'light' | 'dark'

export const THEME_ATTRIBUTE = 'data-theme'
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'
const BACKGROUND_VAR = '--bg'
const PREFERENCE_KEY = 'mm.theme'
const FIXED_THEMES: Partial<Record<AppTheme, Theme>> = { LIGHT: 'light', DARK: 'dark' }

let preference: AppTheme = storedPreference()
let repaint: () => void = () => undefined

export function applyTheme(theme: Theme): `#${string}` {
  const root = document.documentElement
  root.setAttribute(THEME_ATTRIBUTE, theme)
  return getComputedStyle(root).getPropertyValue(BACKGROUND_VAR).trim() as `#${string}`
}

const darkSchemeQuery = (): MediaQueryList | undefined => window.matchMedia?.(DARK_SCHEME_QUERY)

export function systemTheme(fallback: Theme = 'light'): Theme {
  const query = darkSchemeQuery()
  if (!query) return fallback
  return query.matches ? 'dark' : 'light'
}

export function watchSystemTheme(onChange: () => void): void {
  darkSchemeQuery()?.addEventListener?.('change', onChange)
}

export const themeName = (theme: AppTheme): string => ({ SYSTEM: strings.themeSystem, LIGHT: strings.themeLight, DARK: strings.themeDark })[theme]

export function resolveTheme(fallback: Theme): Theme {
  return FIXED_THEMES[preference] ?? fallback
}

export function followThemePreference(paint: () => void): void {
  repaint = paint
  paint()
}

export function applyThemePreference(next: AppTheme): void {
  if (next === preference) return
  preference = next
  storePreference(next)
  repaint()
}

function storedPreference(): AppTheme {
  try {
    const stored = localStorage.getItem(PREFERENCE_KEY)
    return stored === 'LIGHT' || stored === 'DARK' ? stored : 'SYSTEM'
  } catch {
    return 'SYSTEM'
  }
}

function storePreference(next: AppTheme): void {
  try {
    localStorage.setItem(PREFERENCE_KEY, next)
  } catch {
    return
  }
}

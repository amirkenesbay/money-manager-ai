import './tailwind.css'
import '@fontsource/golos-text/400.css'
import '@fontsource/golos-text/700.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { App } from './App'
import './ui/components.css'
import './ui/liquid.css'
import { applyLanguage } from './strings'
import { initTelegram, launchLanguage } from './telegram/telegramEnv'
import { applyTheme, followThemePreference, resolveTheme, systemTheme, watchSystemTheme } from './theme/theme'
import { GlassBackdrop } from './ui/GlassBackdrop'
import { pauseAnimationsWhenHidden } from './ui/motion'
import { followScreenSize } from './ui/screenSize'

const insideTelegram = initTelegram()
if (!insideTelegram) {
  const paintBrowser = () => applyTheme(resolveTheme(systemTheme()))
  followThemePreference(paintBrowser)
  watchSystemTheme(paintBrowser)
}
applyLanguage(launchLanguage())
pauseAnimationsWhenHidden()
followScreenSize()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <GlassBackdrop />
      <App insideTelegram={insideTelegram} />
    </MotionConfig>
  </StrictMode>,
)

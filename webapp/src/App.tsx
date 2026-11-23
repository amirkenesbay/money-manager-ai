import { type ReactNode, useCallback, useState } from 'react'
import type { Me } from './api/types'
import { MainScreen } from './main/MainScreen'
import { useMe } from './me/useMe'
import { SetupScreen } from './setup/SetupScreen'
import { applyThemePreference } from './theme/theme'
import { applyLanguage, strings } from './strings'
import { LoadError } from './ui/LoadError'
import { BootSkeleton } from './ui/Skeleton'
import { StateView } from './ui/StateView'
import { SCREEN } from './ui/styles'

export function App({ insideTelegram }: { insideTelegram: boolean }) {
  if (!insideTelegram) {
    return (
      <Screen>
        <StateView icon={strings.outsideTelegramIcon} title={strings.outsideTelegramTitle} body={strings.outsideTelegramHint} />
      </Screen>
    )
  }
  return <MeScreen />
}

function MeScreen() {
  const { state, reload } = useMe()
  const [changed, setChanged] = useState<Me | null>(null)
  const changeMe = useCallback((next: Me) => {
    applyLanguage(next.language)
    setChanged(next)
  }, [])

  if (state.status === 'loading') {
    return <BootSkeleton />
  }
  if (state.status === 'error' && state.code === 'USER_BLOCKED') {
    return (
      <Screen>
        <StateView icon={strings.blockedIcon} title={strings.blockedTitle} body={state.message ?? undefined} />
      </Screen>
    )
  }
  if (state.status === 'error') {
    return (
      <Screen>
        <LoadError message={state.message} onRetry={reload} />
      </Screen>
    )
  }
  const me = changed ?? state.data
  applyLanguage(me.language)
  applyThemePreference(me.theme)
  if (me.activeGroupId === null || !me.languageSelected) {
    return <SetupScreen me={me} languageOnly={me.activeGroupId !== null} onDone={changeMe} />
  }
  return <MainScreen me={me} activeGroupId={me.activeGroupId} onMeChanged={changeMe} />
}

function Screen({ children }: { children: ReactNode }) {
  return <main className={SCREEN} data-screen>{children}</main>
}

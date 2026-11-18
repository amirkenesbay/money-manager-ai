import { useRef, useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { StateView } from '../ui/StateView'
import { DATE_CHIP, DATE_CHIPS } from '../operation/operationStyles'
import { LINK_BUTTON } from '../ui/styles'
import { CAPTION } from '../ui/textStyles'
import { cn } from '../ui/cn'

const ACCEPTED_FILES = '.csv,.xlsx,.txt,text/csv'
const HERO_ICON = '📥'
const APPS = ['ZENMONEY', 'COINKEEPER', 'MONEY_MANAGER', 'OTHER'] as const

type App = (typeof APPS)[number]

export function ImportPick({ onBack, onFile }: { onBack: () => void; onFile: (file: File) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [app, setApp] = useState<App>('ZENMONEY')
  return (
    <>
      <ScreenHeader title={strings.importTitle} onBack={onBack} />
      <StateView icon={HERO_ICON} title={strings.importHero} body={strings.importFormats}>
        <Button {...tourTarget('import-pick')} onClick={() => input.current?.click()}>{strings.importPick}</Button>
        <p className={cn(CAPTION, 'text-center')}>{strings.importViaBot}</p>
      </StateView>
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_FILES}
        hidden
        aria-label={strings.importPick}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
      <ScreenTour hint="IMPORT" />
      <details className="mt-6" {...tourTarget('import-help')}>
        <summary className={cn(LINK_BUTTON, 'mb-3 cursor-pointer')}>{strings.importHowTo}</summary>
        <div className={DATE_CHIPS}>
          {APPS.map((candidate) => (
            <button key={candidate} type="button" className={DATE_CHIP} aria-pressed={app === candidate} onClick={() => setApp(candidate)}>
              {strings.importApps[candidate]}
            </button>
          ))}
        </div>
        <ol className="m-0 mt-3 pl-5 text-sm text-muted">
          {strings.importSteps[app].map((line) => <li key={line}>{line}</li>)}
        </ol>
      </details>
    </>
  )
}

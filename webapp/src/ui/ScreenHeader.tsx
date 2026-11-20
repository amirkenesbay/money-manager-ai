import type { ReactNode } from 'react'
import { strings } from '../strings'
import { useBackButton } from '../telegram/useBackButton'
import { cn } from './cn'
import { useScrolled } from './useScrolled'
import { LINK_BUTTON } from './styles'
import { TITLE } from './textStyles'

const HEADER = 'sticky top-0 z-3 -mx-gutter flex flex-col items-start bg-transparent px-gutter py-1 [transition:background-color_0.2s_ease,padding_0.2s_ease] in-[[data-screen]:has([data-entry])]:not-has-[[data-slot=back]]:hidden'
const HEADER_COMPACT = 'bg-(--dock-fill) pt-1.5 pb-4 backdrop-dock mask-fade-bottom'
const HEADER_TITLE = cn(TITLE, '[transition:font-size_0.2s_ease] in-[[data-screen]:has([data-entry])]:hidden')

export function ScreenHeader({ title, onBack, action, titleHidden = false }: { title: string; onBack: () => void; action?: ReactNode; titleHidden?: boolean }) {
  const telegramBack = useBackButton(onBack)
  const scrolled = useScrolled()
  return (
    <header className={cn(HEADER, scrolled && HEADER_COMPACT)}>
      {!telegramBack && <button type="button" className={LINK_BUTTON} data-slot="back" onClick={onBack}>{strings.back}</button>}
      <div className="flex w-full items-center justify-between gap-3">
        <h1 className={cn(HEADER_TITLE, scrolled && 'text-lg', titleHidden && 'sr-only')}>{title}</h1>
        {action}
      </div>
    </header>
  )
}

import type { ReactNode } from 'react'
import { strings } from '../strings'
import { useBackButton } from '../telegram/useBackButton'
import { cn } from './cn'
import { useScrolled } from './useScrolled'

const HEADER = 'sticky top-0 z-3 -mx-gutter flex flex-col items-start bg-transparent px-gutter py-1 [transition:background-color_0.2s_ease,padding_0.2s_ease] in-[.screen:has([data-entry])]:not-has-[.link-button]:hidden'
const HEADER_COMPACT = 'bg-(--dock-fill) pt-1.5 pb-4 backdrop-dock mask-fade-bottom'
const TITLE = 'title [transition:font-size_0.2s_ease] in-[.screen:has([data-entry])]:hidden'

export function ScreenHeader({ title, onBack, action }: { title: string; onBack: () => void; action?: ReactNode }) {
  const telegramBack = useBackButton(onBack)
  const scrolled = useScrolled()
  return (
    <header className={cn(HEADER, scrolled && HEADER_COMPACT)}>
      {!telegramBack && <button type="button" className="link-button" onClick={onBack}>{strings.back}</button>}
      <div className="flex w-full items-center justify-between gap-3">
        <h1 className={cn(TITLE, scrolled && 'text-lg')}>{title}</h1>
        {action}
      </div>
    </header>
  )
}

import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { strings } from '../strings'
import { selectionTick, tapImpact } from '../telegram/haptics'
import { ChartIcon, GridIcon, HomeIcon, ListIcon, MicIcon } from './icons'
import { type Tab, TABS } from './tabs'
import { useLiquidKick } from './liquid'
import { useLongPress } from './useLongPress'
import { cn } from './cn'
import { TAB_BAR, TAB_DOCK } from './tabBarStyles'
import { tourTarget } from '../onboarding/tourTarget'

const TAB_ICONS: Record<Tab, ReactNode> = {
  home: <HomeIcon />,
  operations: <ListIcon />,
  reports: <ChartIcon />,
  more: <GridIcon />,
}

const tabLabel = (tab: Tab): string => {
  const labels: Record<Tab, string> = {
    home: strings.tabHome,
    operations: strings.operationsTitle,
    reports: strings.reportsTitle,
    more: strings.tabMore,
  }
  return labels[tab]
}

const MIC_SLOT = 2

const TAB = 'relative z-1 grid size-13 place-items-center rounded-full border-0 bg-transparent p-0 text-muted aria-[current=page]:text-text short:size-12 shorter:size-11'
const INDICATOR = 'pointer-events-none absolute top-1/2 left-0 size-13 rounded-full bg-glass-strong shadow-glass-sm [transform:translate(var(--indicator-x,0),-50%)] [transition:transform_0.38s_cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none short:size-12 shorter:size-11'
const MIC_SLOT_BOX = 'relative h-13 w-15.5 short:h-12 short:w-14 shorter:h-11 shorter:w-13'
const MIC = 'absolute bottom-1 left-1/2 grid size-15.5 place-items-center rounded-full border-0 bg-(--mic-fill) bg-[linear-gradient(180deg,var(--glass-rim-soft),transparent_55%)] text-on-glass-accent shadow-glass-accent backdrop-glass [transform:translateX(-50%)] [transition:transform_var(--press)] active:[transform:translateX(-50%)_scale(0.95)] motion-reduce:transition-none [&_svg]:size-7 short:size-14 shorter:size-13'

export function TabBar({ active, onSelect, onRecordVoice, onShowQuestions }: {
  active: Tab
  onSelect: (tab: Tab) => void
  onRecordVoice: () => void
  onShowQuestions: () => void
}) {
  const nav = useRef<HTMLElement>(null)
  const [indicatorX, setIndicatorX] = useState<number | null>(null)
  const kick = useLiquidKick(indicatorX)

  useLayoutEffect(() => {
    const current = nav.current?.querySelector<HTMLElement>('button[aria-current="page"]')
    setIndicatorX(current ? current.offsetLeft : null)
  }, [active])

  const micPress = useLongPress(onRecordVoice, () => {
    tapImpact()
    onShowQuestions()
  })
  const tabButton = (tab: Tab) => {
    const current = tab === active
    return (
      <button key={tab} type="button" className={TAB} {...tourTarget(`tab-${tab}`)} aria-label={tabLabel(tab)} aria-current={current ? 'page' : undefined} onClick={() => { selectionTick(); onSelect(tab) }}>
        {TAB_ICONS[tab]}
      </button>
    )
  }
  return (
    <div className={TAB_DOCK}>
      <nav ref={nav} className={TAB_BAR} aria-label={strings.tabBarLabel}>
        {indicatorX !== null && <span className={cn(INDICATOR, kick)} style={{ '--indicator-x': `${indicatorX}px` } as CSSProperties} aria-hidden="true" />}
        {TABS.slice(0, MIC_SLOT).map(tabButton)}
        <span className={MIC_SLOT_BOX}>
          <button type="button" className={MIC} {...tourTarget('voice')} aria-label={strings.recordVoice} {...micPress}><MicIcon /></button>
        </span>
        {TABS.slice(MIC_SLOT).map(tabButton)}
      </nav>
    </div>
  )
}

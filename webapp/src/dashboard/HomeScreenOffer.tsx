import { useState } from 'react'
import { strings } from '../strings'
import { useHomeScreen } from '../telegram/homeScreen'
import { Button } from '../ui/Button'
import { PhoneIcon } from '../ui/icons'
import { HomeScreenGuide } from './HomeScreenGuide'
import { LINK_BUTTON } from '../ui/styles'
import { CAPTION } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { ROW_MAIN_WRAP, ROW_TITLE } from '../ui/rowStyles'

export function HomeScreenOffer() {
  const homeScreen = useHomeScreen()
  const [postponed, setPostponed] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  if (homeScreen.state !== 'available' || postponed) return null

  return (
    <section className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 border-y border-line py-3.5" aria-label={strings.homeScreenOfferTitle}>
      <span className="inline-flex size-9 items-center justify-center rounded-xl bg-(--tint) text-accent" aria-hidden="true"><PhoneIcon /></span>
      <span className={ROW_MAIN_WRAP}>
        <span className={ROW_TITLE}>{strings.homeScreenOfferTitle}</span>
        <span className={CAPTION}>{strings.homeScreenOfferBody}</span>
        <button type="button" className={cn(LINK_BUTTON, 'self-start')} onClick={() => setGuideOpen(true)}>{strings.homeScreenHowTo}</button>
      </span>
      <span className="col-start-2 flex items-center gap-3">
        <Button size="small" onClick={homeScreen.add}>{strings.homeScreenAdd}</Button>
        <button type="button" className={LINK_BUTTON} onClick={() => setPostponed(true)}>{strings.homeScreenLater}</button>
      </span>
      {guideOpen && <HomeScreenGuide onAdd={() => { setGuideOpen(false); homeScreen.add() }} onClose={() => setGuideOpen(false)} />}
    </section>
  )
}

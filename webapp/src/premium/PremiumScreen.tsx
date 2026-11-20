import type { Me } from '../api/types'
import { formatDate } from '../format'
import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { Moment } from '../three/Moment'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { CrownIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { cn } from '../ui/cn'
import { CAPTION, HINT } from '../ui/textStyles'

const CROWN = 'flex size-24 items-center justify-center rounded-full bg-glass shadow-glass backdrop-glass'
const CROWN_CORE = 'flex size-[4.25rem] items-center justify-center rounded-full bg-accent text-on-accent shadow-glass-accent'
const CRYSTAL_INPUT = {}

export function PremiumScreen({ me, onBack }: { me: Me; onBack: () => void }) {
  const { subscription, language } = me
  const paid = subscription.tier === 'PAID'
  const forever = paid && subscription.expiresAt === null
  const tagline = !paid
    ? strings.premiumTagline
    : subscription.expiresAt ? strings.premiumActiveBody(formatDate(subscription.expiresAt, language)) : strings.premiumForeverBody

  return (
    <>
      <ScreenHeader title={strings.premiumTitle} onBack={onBack} titleHidden />
      <section className="flex flex-1 flex-col items-center justify-center gap-2.5">
        <Moment
          kind="crystal"
          input={CRYSTAL_INPUT}
          className="size-72"
          fallback={<span className={CROWN} aria-hidden="true"><span className={CROWN_CORE}><CrownIcon /></span></span>}
        />
        <h2 className="font-num text-[1.625rem]">{paid ? strings.premiumActiveTitle : strings.premiumTitle}</h2>
        <p className={cn(HINT, 'text-center')}>{tagline}</p>
      </section>
      <BottomBar>
        <div className="flex w-full flex-col items-stretch gap-2.5">
          {!forever && (
            <Button variant={paid ? 'secondary' : 'main'} onClick={() => openExternalLink(subscription.subscribeUrl)}>
              {paid ? strings.extendPremium : strings.subscribePremium}
            </Button>
          )}
          <p className={cn(CAPTION, 'flex flex-col text-center')}>
            <span>{strings.premiumAiPerDay(subscription.aiRequestsPerDayPaid)}</span>
            <span>{strings.tributeNote}</span>
          </p>
        </div>
      </BottomBar>
    </>
  )
}

import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { ChevronRightIcon, LockIcon } from './icons'
import { CAPTION } from './textStyles'

export function PremiumOffer({ historyDaysBack, subscribeUrl }: { historyDaysBack: number | null; subscribeUrl: string }) {
  return (
    <button type="button" className="premium-offer pressable" onClick={() => openExternalLink(subscribeUrl)}>
      <span className="text-accent"><LockIcon /></span>
      <span className="row-main">
        <span className="row-title">{strings.premiumHistoryTitle(historyDaysBack)}</span>
        <span className={CAPTION}>{strings.premiumHistoryHint}</span>
      </span>
      <ChevronRightIcon />
    </button>
  )
}

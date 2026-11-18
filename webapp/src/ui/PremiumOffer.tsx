import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { ChevronRightIcon, LockIcon } from './icons'
import { CAPTION } from './textStyles'
import { ROW_MAIN, ROW_TITLE } from './rowStyles'

export function PremiumOffer({ historyDaysBack, subscribeUrl }: { historyDaysBack: number | null; subscribeUrl: string }) {
  return (
    <button type="button" className="premium-offer pressable" onClick={() => openExternalLink(subscribeUrl)}>
      <span className="text-accent"><LockIcon /></span>
      <span className={ROW_MAIN}>
        <span className={ROW_TITLE}>{strings.premiumHistoryTitle(historyDaysBack)}</span>
        <span className={CAPTION}>{strings.premiumHistoryHint}</span>
      </span>
      <ChevronRightIcon />
    </button>
  )
}

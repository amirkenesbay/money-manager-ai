import { percentOf } from '../percent'
import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { Button } from './Button'
import { Meter } from './Meter'
import { ScreenHeader } from './ScreenHeader'
import { StateView } from './StateView'
import { AMOUNT, CAPTION } from './textStyles'

const LIMIT_ICON = '💎'

export function LimitScreen({ header, title, body, meterLabel, used, limit, subscribeUrl, backLabel, onBack }: {
  header: string
  title: string
  body: string
  meterLabel: string
  used: number
  limit: number
  subscribeUrl: string
  backLabel: string
  onBack: () => void
}) {
  return (
    <>
      <ScreenHeader title={header} onBack={onBack} />
      <StateView icon={LIMIT_ICON} title={title} body={body}>
        <div className="flex flex-col gap-2.5 rounded-[1.25rem] px-4.5 py-3.5 text-left shadow-glass-well">
          <span className="flex justify-between gap-3">
            <span className={CAPTION}>{meterLabel}</span>
            <span className={AMOUNT}>{strings.limitCounter(used, limit)}</span>
          </span>
          <Meter percent={percentOf(used, limit)} />
        </div>
        <Button onClick={() => openExternalLink(subscribeUrl)}>{strings.getPremium}</Button>
        <Button variant="secondary" onClick={onBack}>{backLabel}</Button>
      </StateView>
    </>
  )
}

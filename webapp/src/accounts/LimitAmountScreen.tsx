import type { Account, Currency } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { CAPTION, ERROR_TEXT } from '../ui/textStyles'
import type { AccountChange } from './accountChange'
import { shapeOf, tintOf } from './accountLook'
import { accountCaption } from './accountNaming'
import { AmountScreen } from './AmountScreen'
import { AmountSubject } from './AmountSubject'
import { useAccountLimit } from './useAccountLimit'

export function LimitAmountScreen({ groupId, account, currency, language, onDone, onBack }: {
  groupId: string
  account: Account
  currency: Currency
  language: string
  onDone: (change: AccountChange) => void
  onBack: () => void
}) {
  const limits = useAccountLimit(groupId, account.id, onDone)
  const hasPreviousMonth = Number(account.previousMonthSpent) > 0
  return (
    <AmountScreen
      title={strings.limitScreenTitle(account.name)}
      initial={account.monthlyLimit ?? '0'}
      currency={currency}
      language={language}
      note={() => (
        <>
          {limits.error && <span className={ERROR_TEXT} role="alert">{limits.error.message}</span>}
          {hasPreviousMonth && <span className={CAPTION}>{strings.limitPreviousMonth(formatMoney(account.previousMonthSpent, currency, language))}</span>}
        </>
      )}
      onDone={(value) => void limits.save(Number(value) > 0 ? Number(value) : null)}
      onBack={onBack}
    >
      <AmountSubject shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} name={account.name} caption={accountCaption(account.bank, account.kind)} />
    </AmountScreen>
  )
}

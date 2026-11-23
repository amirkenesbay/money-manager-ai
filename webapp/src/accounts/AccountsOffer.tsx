import type { AccountsOverview, Currency } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { AMOUNT, SECTION_TITLE } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { tintOf } from './accountLook'
import { homeBanksOf } from './banks/bankRegions'

const CARD = 'glass flex flex-col gap-3.5 rounded-[1.625rem] p-4 animate-[appear_0.5s_var(--liquid-settle)_both]'
const BANK_STACK = 'flex flex-none *:ring-2 *:ring-(--bg) [&>*+*]:-ml-2'

export function AccountsOffer({ overview, currency, language, onOpen }: { overview: AccountsOverview; currency: Currency; language: string; onOpen: () => void }) {
  if (Number(overview.unassigned) > 0) return <UnassignedCard amount={overview.unassigned} currency={currency} language={language} onOpen={onOpen} />
  if (overview.accounts.length === 0) return <NoAccountsCard onOpen={onOpen} />
  return null
}

function UnassignedCard({ amount, currency, language, onOpen }: { amount: string; currency: Currency; language: string; onOpen: () => void }) {
  return (
    <section className={CARD} aria-label={strings.accountsUnassigned}>
      <div className="flex items-center gap-3">
        <span className={BANK_STACK} aria-hidden="true">
          {homeBanksOf(currency).map((bank) => <AccountIcon key={bank.id} shape="card" tint={tintOf(bank.color)} bank={bank.name} size="chip" />)}
        </span>
        <span className={cn(SECTION_TITLE, 'min-w-0 flex-1 truncate')}>{strings.accountsUnassigned}</span>
        <b className={cn(AMOUNT, 'text-lg')} data-secret>{formatMoney(amount, currency, language)}</b>
      </div>
      <Button variant="secondary" size="small" onClick={onOpen}>{strings.accountsSpread}</Button>
    </section>
  )
}

function NoAccountsCard({ onOpen }: { onOpen: () => void }) {
  return (
    <section className={cn(CARD, 'items-center text-center')}>
      <h2 className={SECTION_TITLE}>{strings.accountsEmptyTitle}</h2>
      <Button variant="secondary" size="small" onClick={onOpen}>{strings.accountsAdd}</Button>
    </section>
  )
}

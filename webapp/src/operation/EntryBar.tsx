import type { ReactNode } from 'react'
import type { Account, CategoryType, Currency } from '../api/types'
import { AccountIcon } from '../accounts/AccountIcon'
import { shapeOf, tintOf } from '../accounts/accountLook'
import { tourTarget } from '../onboarding/tourTarget'
import { strings } from '../strings'
import { Chip } from '../ui/Chip'
import { BAR_CHIP, ICON_CHIP, ICON_CHIP_ON } from '../ui/chipStyles'
import { cn } from '../ui/cn'
import { PencilIcon, SwapIcon } from '../ui/icons'
import { Segmented } from '../ui/Segmented'
import { ENTRY_BAR } from './operationStyles'

const OPERATION_TYPES: CategoryType[] = ['EXPENSE', 'INCOME']
const ACCOUNT_CHIP = cn(BAR_CHIP, 'min-w-0 max-w-[8.25rem] flex-[0_1_auto] gap-[0.3125rem] pr-2.5 pl-[0.3125rem]')

export function EntryBar({ type, account, fallback, currency, foreign, detailsCount, onType, onAccount, onCurrency, onDetails }: {
  type: CategoryType
  account: Account | null
  fallback: ReactNode
  currency: Currency
  foreign: boolean
  detailsCount: number
  onType: (type: CategoryType) => void
  onAccount: () => void
  onCurrency: () => void
  onDetails: () => void
}) {
  return (
    <div className={ENTRY_BAR}>
      <div className="flex-none" {...tourTarget('form-type')}>
        <Segmented label={strings.operationTypeLabel} options={OPERATION_TYPES} value={type} optionKey={(option) => option} optionLabel={strings.operationType} onChange={onType} />
      </div>
      {account
        ? (
          <Chip className={ACCOUNT_CHIP} aria-label={strings.accountChip(account.name)} onClick={onAccount}>
            <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} size="chip" />
            <span className="truncate">{account.name}</span>
          </Chip>
        )
        : fallback}
      <Chip className={cn(ICON_CHIP, 'ml-auto', foreign && ICON_CHIP_ON)} aria-label={`${strings.currencyFieldLabel}: ${currency}`} title={strings.convertToggle} onClick={onCurrency}>
        <SwapIcon />
      </Chip>
      <Chip
        className={cn(ICON_CHIP, detailsCount > 0 && ICON_CHIP_ON)}
        {...tourTarget('form-repeat')}
        aria-label={detailsCount > 0 ? strings.moreDetailsCount(detailsCount) : strings.moreDetails}
        onClick={onDetails}
      >
        <PencilIcon />
      </Chip>
    </div>
  )
}

import type { ReactNode } from 'react'
import type { Account, Currency } from '../api/types'
import { strings } from '../strings'
import { ChevronRightIcon, SwapIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { withMotion } from '../ui/motion'
import { AccountRow } from './AccountRow'
import { banksOf, tintOf } from './accountLook'
import { OwnerAvatars } from './OwnerAvatars'
import { ownerName, ownerOrder, type Owners } from './owners'
import { ROWS } from './accountStyles'
import { SHEET_TITLE } from '../ui/textStyles'

interface PickGroup {
  key: string
  title: string
  mark: ReactNode
  accounts: Account[]
}

function groupsOf(accounts: Account[], owners: Owners | null | undefined): PickGroup[] {
  if (!owners) {
    return banksOf(accounts).map((bank) => ({ key: bank.name, title: bank.name, mark: <i style={{ background: tintOf(bank.color) }} />, accounts: bank.accounts }))
  }
  return ownerOrder(owners)
    .map((ownerId) => ({ key: String(ownerId), title: ownerName(owners, ownerId), mark: <OwnerAvatars owners={owners} ownerIds={[ownerId]} />, accounts: accounts.filter((account) => account.ownerId === ownerId) }))
    .filter((group) => group.accounts.length > 0)
}

export function AccountPickerSheet({ title, accounts, owners, selectedId, excludedId, currency, language, onPick, onTransfer, onClose }: {
  title: string
  accounts: Account[]
  owners?: Owners | null
  selectedId: string | null
  excludedId?: string | null
  currency: Currency
  language: string
  onPick: (account: Account) => void
  onTransfer?: () => void
  onClose: () => void
}) {
  const pick = (account: Account) => withMotion('dismiss', () => onPick(account))
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{title}</h2>
      {groupsOf(accounts, owners).map((group) => (
        <section key={group.key} className="flex flex-col gap-2" aria-label={group.title}>
          <span className="mx-1.5 mt-1 mb-0 flex items-center gap-2 text-sm font-semibold text-muted [&_i]:size-2.5 [&_i]:rounded-[5px]">{group.mark}{group.title}</span>
          <div className={ROWS}>
            {group.accounts.map((account) => (
              <AccountRow
                key={account.id}
                account={account}
                currency={currency}
                language={language}
                selected={account.id === selectedId}
                disabled={account.id === excludedId}
                tag={account.id === excludedId ? strings.accountFrom : undefined}
                note={excludedId !== undefined && account.kind === 'CREDIT' && Number(account.balance) < 0 ? strings.accountRepayDebt : owners ? account.bank : undefined}
                onClick={() => pick(account)}
              />
            ))}
          </div>
        </section>
      ))}
      {onTransfer && (
        <button type="button" className="glass pressable flex min-h-14 items-center gap-3 rounded-[20px] py-0 pr-3.5 pl-2 text-left text-lg font-semibold text-text" onClick={onTransfer}>
          <span className="grid size-[2.375rem] place-items-center rounded-xl bg-(--accent-wash) text-accent" aria-hidden="true"><SwapIcon /></span>
          <span className="flex-1">{strings.accountTransferBetween}</span>
          <ChevronRightIcon />
        </button>
      )}
    </Sheet>
  )
}

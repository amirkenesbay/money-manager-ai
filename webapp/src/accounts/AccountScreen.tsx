import { useState } from 'react'
import type { Account, Group } from '../api/types'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { CheckIcon, ClockIcon, PencilIcon, SwapIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { AccountActions } from './AccountActions'
import type { AccountChange } from './accountChange'
import type { Bank } from './accountLook'
import { ACCOUNTS_PAGE, ENTER_SLIDE } from './accountStyles'
import { AccountHero } from './AccountHero'
import { AccountSheet } from './AccountSheet'
import { LimitAmountScreen } from './LimitAmountScreen'
import { canManageAccount, type Owners } from './owners'
import { RecentOperations } from './RecentOperations'

export type AccountPanel = 'edit' | 'limit'

export function AccountScreen({ group, account, banks, owners, language, initialPanel = null, onBack, onTransfer, onReconcile, onChanged }: {
  group: Group
  account: Account
  banks: Bank[]
  owners: Owners | null
  language: string
  initialPanel?: AccountPanel | null
  onBack: () => void
  onTransfer: (fromAccountId: string) => void
  onReconcile: (accounts: Account[]) => void
  onChanged: (change: AccountChange) => void
}) {
  const [panel, setPanel] = useState<AccountPanel | null>(initialPanel)
  const done = (change: AccountChange) => {
    setPanel(null)
    onChanged(change)
  }
  if (panel === 'limit') {
    return <LimitAmountScreen groupId={group.id} account={account} currency={group.currency} language={language} onDone={done} onBack={() => setPanel(null)} />
  }
  return (
    <div className={cn(ACCOUNTS_PAGE, ENTER_SLIDE)}>
      <ScreenHeader title={account.name} titleHidden onBack={onBack} />
      <AccountHero account={account} owners={owners} currency={group.currency} language={language} />
      <AccountActions actions={[
        { label: strings.accountTransfer, icon: <SwapIcon />, onClick: () => onTransfer(account.id) },
        ...(canManageAccount(group, owners, account) ? [
          { label: strings.accountReconcileShort, icon: <CheckIcon />, onClick: () => onReconcile([account]) },
          { label: strings.accountLimitLabel, icon: <ClockIcon />, onClick: () => setPanel('limit') },
          { label: strings.accountEdit, icon: <PencilIcon />, onClick: () => setPanel('edit') },
        ] : []),
      ]} />
      <RecentOperations group={group} accounts={[account]} fallbackName={account.name} owners={owners} language={language} />
      {panel === 'edit' && <AccountSheet groupId={group.id} banks={banks} owners={owners} account={account} currency={group.currency} language={language} onDone={done} onClose={() => setPanel(null)} />}
    </div>
  )
}

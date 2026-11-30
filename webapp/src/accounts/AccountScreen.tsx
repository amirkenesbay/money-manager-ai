import { useState } from 'react'
import { motion } from 'motion/react'
import type { Account, Group } from '../api/types'
import { strings } from '../strings'
import { CheckIcon, ClockIcon, PencilIcon, SwapIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { ScreenHeader } from '../ui/ScreenHeader'
import { AccountActions } from './AccountActions'
import type { AccountChange } from './accountChange'
import type { Bank } from './accountLook'
import { SLIDE_ENTER, SLIDE_SHOWN } from './accountMotion'
import { ACCOUNTS_PAGE } from './accountStyles'
import { AccountHero } from './AccountHero'
import { AccountSheet } from './AccountSheet'
import { LimitAmountScreen } from './LimitAmountScreen'
import { canManageAccount, type Owners } from './owners'
import { RecentOperations } from './RecentOperations'

type Panel = 'edit' | 'limit'

export function AccountScreen({ group, account, banks, owners, language, onBack, onTransfer, onReconcile, onChanged }: {
  group: Group
  account: Account
  banks: Bank[]
  owners: Owners | null
  language: string
  onBack: () => void
  onTransfer: (fromAccountId: string) => void
  onReconcile: (accounts: Account[]) => void
  onChanged: (change: AccountChange) => void
}) {
  const [panel, setPanel] = useState<Panel | null>(null)
  const done = (change: AccountChange) => {
    setPanel(null)
    onChanged(change)
  }
  if (panel === 'limit') {
    return <LimitAmountScreen groupId={group.id} account={account} currency={group.currency} language={language} onDone={done} onBack={() => setPanel(null)} />
  }
  return (
    <motion.div className={ACCOUNTS_PAGE} initial={SLIDE_ENTER} animate={SLIDE_SHOWN} transition={LIQUID_SPRING}>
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
    </motion.div>
  )
}

import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, Group } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { CheckIcon, PlusIcon, SwapIcon } from '../ui/icons'
import { ROW_MOTION } from '../ui/motion'
import { ScreenHeader } from '../ui/ScreenHeader'
import { AccountRow } from './AccountRow'
import type { AccountChange } from './accountChange'
import type { Bank } from './accountLook'
import { ACCOUNTS_PAGE, ROW, ROWS } from './accountStyles'
import { BankHero } from './BankHero'
import { FreshRow } from './FreshRow'
import { NewAccountFlow } from './newAccount/NewAccountFlow'
import { canManageAccount, type Owners } from './owners'
import { RecentOperations } from './RecentOperations'
import { WobbleDrop } from './WobbleDrop'

const ROW_STAGGER_S = 0.06
const ADD_ROW = `${ROW} gap-3 text-[1rem] font-semibold text-accent`

export function BankScreen({ group, bank, banks, freshId, owners, language, onBack, onOpenAccount, onTransfer, onReconcile, onChanged }: {
  group: Group
  bank: Bank
  banks: Bank[]
  freshId: string | null
  owners: Owners | null
  language: string
  onBack: () => void
  onOpenAccount: (accountId: string) => void
  onTransfer: (fromAccountId: string | null) => void
  onReconcile: (accounts: Account[]) => void
  onChanged: (change: AccountChange) => void
}) {
  const [creating, setCreating] = useState(false)
  const manageable = bank.accounts.filter((account) => canManageAccount(group, owners, account))
  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={bank.name} titleHidden onBack={onBack} />
      <BankHero bank={bank} owners={owners} currency={group.currency} language={language} />
      <div className={ROWS}>
        <AnimatePresence initial={false}>
          {bank.accounts.map((account, index) => (
            <motion.div key={account.id} data-drag-row {...ROW_MOTION} transition={{ ...ROW_MOTION.transition, delay: index * ROW_STAGGER_S }}>
              <FreshRow fresh={account.id === freshId}>
                <AccountRow account={account} currency={group.currency} language={language} onClick={() => onOpenAccount(account.id)} />
              </FreshRow>
            </motion.div>
          ))}
        </AnimatePresence>
        <div data-drag-row>
          <button type="button" className={ADD_ROW} onClick={() => setCreating(true)}>
            <WobbleDrop><PlusIcon /></WobbleDrop>{strings.accountMoreIn(bank.name)}
          </button>
        </div>
      </div>
      <RecentOperations group={group} accounts={bank.accounts} fallbackName={bank.name} owners={owners} language={language} />
      <BottomBar>
        <Button variant="secondary" onClick={() => onTransfer(bank.accounts[0]?.id ?? null)}><SwapIcon />{strings.accountTransfer}</Button>
        {manageable.length > 0 && <Button variant="secondary" onClick={() => onReconcile(manageable)}><CheckIcon />{strings.accountReconcile(bank.name)}</Button>}
      </BottomBar>
      {creating && (
        <NewAccountFlow groupId={group.id} banks={banks} owners={owners} currency={group.currency} language={language} initialBank={bank.name}
          onDone={(change) => { setCreating(false); onChanged(change) }} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}

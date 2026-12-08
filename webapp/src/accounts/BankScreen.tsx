import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, Group } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { CheckIcon, PlusIcon, SwapIcon } from '../ui/icons'
import { ROW_MOTION } from '../ui/motion'
import { ScreenHeader } from '../ui/ScreenHeader'
import type { AccountChange } from './accountChange'
import type { Bank } from './accountLook'
import { ACCOUNTS_PAGE, BANK_PILL, BANK_ROWS, ROW } from './accountStyles'
import type { AccountPanel } from './AccountScreen'
import { BankAccountRow } from './BankAccountRow'
import { BankHero } from './BankHero'
import { FreshRow } from './FreshRow'
import { NewAccountFlow } from './newAccount/NewAccountFlow'
import { canManageAccount, type Owners } from './owners'
import { RecentOperations } from './RecentOperations'
import { WobbleDrop } from './WobbleDrop'

const ROW_STAGGER_S = 0.06
const ADD_ROW = cn(ROW, BANK_PILL, 'gap-3 bg-glass text-[1rem] font-semibold text-accent')

export function BankScreen({ group, bank, banks, freshId, owners, language, onBack, onOpenAccount, onDeleteAccount, onTransfer, onReconcile, onChanged }: {
  group: Group
  bank: Bank
  banks: Bank[]
  freshId: string | null
  owners: Owners | null
  language: string
  onBack: () => void
  onOpenAccount: (accountId: string, panel?: AccountPanel) => void
  onDeleteAccount: (account: Account) => void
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
      <div className={BANK_ROWS}>
        <AnimatePresence initial={false}>
          {bank.accounts.map((account, index) => (
            <motion.div key={account.id} {...ROW_MOTION} transition={{ ...ROW_MOTION.transition, delay: index * ROW_STAGGER_S }}>
              <FreshRow fresh={account.id === freshId}>
                <BankAccountRow account={account} currency={group.currency} language={language} manageable={canManageAccount(group, owners, account)}
                  onOpen={(panel) => onOpenAccount(account.id, panel)} onTransfer={() => onTransfer(account.id)} onDelete={() => onDeleteAccount(account)} />
              </FreshRow>
            </motion.div>
          ))}
        </AnimatePresence>
        <button type="button" className={ADD_ROW} onClick={() => setCreating(true)}>
          <WobbleDrop><PlusIcon /></WobbleDrop>{strings.accountMoreIn(bank.name)}
        </button>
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

import { useState } from 'react'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ConfirmSheet } from '../ui/ConfirmSheet'
import { NameField } from '../ui/NameField'
import { Sheet } from '../ui/Sheet'
import { ERROR_TEXT, HINT, SHEET_TITLE } from '../ui/textStyles'
import { useSubmit } from '../ui/useSubmit'
import { type AccountChange, accountToast } from './accountChange'
import { type Bank, bankCaption } from './accountLook'
import { MAX_NAME_LENGTH } from './accountNaming'
import { deleteBank, renameBank } from './accountsApi'

interface BankSheetProps {
  groupId: string
  bank: Bank
  onDone: (change: AccountChange) => void
  onClose: () => void
}

export function RenameBankSheet({ groupId, bank, onDone, onClose }: BankSheetProps) {
  const [name, setName] = useState(bank.name)
  const submit = useSubmit()
  const trimmed = name.trim()
  const save = async () => {
    const result = await submit.run(() => renameBank(groupId, bank.name, trimmed), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: accountToast(strings.bankRenamed, 'changed', trimmed) })
  }
  return (
    <Sheet label={strings.bankRenameTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.bankRenameTitle}</h2>
      <NameField label={strings.accountNameLabel} value={name} placeholder={bank.name} maxLength={MAX_NAME_LENGTH} error={null} onChange={setName} />
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <Button disabled={trimmed === '' || trimmed === bank.name || submit.pending} onClick={save}>{submit.pending ? strings.saving : strings.save}</Button>
    </Sheet>
  )
}

export function DeleteBankSheet({ groupId, bank, onDone, onClose }: BankSheetProps) {
  return (
    <ConfirmSheet title={strings.bankDeleteTitle(bank.name, bankCaption(bank))} confirmLabel={strings.delete} onConfirm={() => deleteBank(groupId, bank.name)}
      onDone={() => onDone({ overview: null, toast: accountToast(strings.bankDeleted, 'deleted', bank.name) })} onClose={onClose}>
      <p className={HINT}>{strings.accountDeleteHint}</p>
    </ConfirmSheet>
  )
}

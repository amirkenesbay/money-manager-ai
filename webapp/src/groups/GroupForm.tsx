import { useRef, useState } from 'react'
import type { Currency, Group } from '../api/types'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { useLiquidKick } from '../ui/liquid'
import { useTypewriter } from '../ui/useTypewriter'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { NameField } from '../ui/NameField'
import { ScreenHeader } from '../ui/ScreenHeader'
import { useConfirmClosing } from '../ui/useConfirmClosing'
import { useNameInput } from '../ui/useNameInput'
import { useSubmit } from '../ui/useSubmit'
import { CurrencyChoices } from './CurrencyChoices'
import { CUSTOM_PURPOSE, type GroupPurpose, purposeIcon } from './groupPurposes'
import { GroupPurposeTiles } from './GroupPurposeTiles'
import { createGroup } from './groupsApi'
import { FIELD_GROUP, FIELD_LABEL } from '../ui/fieldStyles'
import { CAPTION, ERROR_TEXT } from '../ui/textStyles'

export const MAX_GROUP_NAME_LENGTH = 50

export function GroupForm({ defaultCurrency, onBack, onCreated }: {
  defaultCurrency: Currency
  onBack: () => void
  onCreated: (group: Group, purpose: GroupPurpose | null) => void
}) {
  const [currency, setCurrency] = useState(defaultCurrency)
  const submit = useSubmit()
  const name = useNameInput('', submit.clearError)
  const [purpose, setPurpose] = useState<GroupPurpose | null>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const typing = useTypewriter(name.change)
  const iconKick = useLiquidKick(purpose)

  useConfirmClosing(name.value.trim() !== '')

  const save = async () => {
    const trimmed = name.require()
    if (trimmed === null) return
    const result = await submit.run(() => createGroup(trimmed, currency), strings.saveFailed)
    if (result.ok) onCreated(result.value, purpose)
  }

  const pickPurpose = (picked: GroupPurpose) => {
    setPurpose(picked)
    if (picked !== CUSTOM_PURPOSE) {
      typing.type(strings.groupPurposes[picked].name)
      return
    }
    typing.cancel()
    name.change('')
    nameInput.current?.focus()
  }

  const editName = (text: string) => {
    typing.cancel()
    name.change(text)
  }

  const nameError = name.missingError ?? (submit.error?.code === 'GROUP_DUPLICATE' ? submit.error.message : null)
  const otherError = submit.error && submit.error.code !== 'GROUP_DUPLICATE' ? submit.error.message : null

  return (
    <>
      <ScreenHeader title={strings.newGroupTitle} onBack={onBack} />
      <NameField label={strings.nameLabel} value={name.value} placeholder={strings.groupPurposes.family.name} maxLength={MAX_GROUP_NAME_LENGTH} error={nameError} icon={<GlassIcon kind={purposeIcon(purpose)} className={iconKick} />} inputRef={nameInput} onChange={editName} />
      <fieldset className={FIELD_GROUP}>
        <legend className={FIELD_LABEL}>{strings.groupPurposeLabel}</legend>
        <GroupPurposeTiles value={purpose} onPick={pickPurpose} />
      </fieldset>
      <fieldset className={FIELD_GROUP}>
        <legend className={FIELD_LABEL}>{strings.currencyFieldLabel}</legend>
        <CurrencyChoices value={currency} onChange={setCurrency} />
        <p className={CAPTION}>{strings.currencyFieldHint}</p>
      </fieldset>
      {otherError && <p className={ERROR_TEXT} role="alert">{otherError}</p>}
      <BottomBar>
        <Button disabled={submit.pending} onClick={save}>{submit.pending ? strings.saving : strings.createGroup}</Button>
      </BottomBar>
    </>
  )
}

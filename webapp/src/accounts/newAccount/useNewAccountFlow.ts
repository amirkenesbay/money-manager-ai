import { useState } from 'react'
import type { AccountColor, AccountKind, Currency } from '../../api/types'
import { strings } from '../../strings'
import { playHaptic } from '../../telegram/haptics'
import { prefersLessMotion } from '../../ui/motion'
import { useSubmit } from '../../ui/useSubmit'
import { type AccountChange, accountToast } from '../accountChange'
import type { Bank, PresetBank } from '../accountLook'
import { defaultAccountName } from '../accountNaming'
import { type AccountInput, createAccount, setAccountLimit } from '../accountsApi'
import { presetsOf } from '../bankPresets'
import type { OwnerId } from '../owners'
import { useAmountText } from '../useAmountText'
import { initialBalanceOf, stepsOf } from './newAccountPlan'

const POUR_MS = 650

interface Draft {
  bank: string
  color: AccountColor
  kind: AccountKind
  ownerId: OwnerId
  name: string
  monthlyLimit: number | null
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export function useNewAccountFlow({ groupId, banks, currency, ownerId, initialBank, onDone }: {
  groupId: string
  banks: Bank[]
  currency: Currency
  ownerId: OwnerId
  initialBank: string | null
  onDone: (change: AccountChange) => void
}) {
  const withBankStep = initialBank === null
  const [draft, setDraft] = useState<Draft>(() => {
    const presets = presetsOf(banks, currency)
    const start = presets.find((preset) => preset.bank === initialBank) ?? presets[0]
    return { bank: start.bank, color: start.color, kind: 'CARD', ownerId, name: '', monthlyLimit: null }
  })
  const [stepIndex, setStepIndex] = useState(0)
  const [pouring, setPouring] = useState(false)
  const balance = useAmountText('0')
  const creditLimit = useAmountText('0')
  const submit = useSubmit()
  const steps = stepsOf(draft.kind, withBankStep)
  const step = steps[stepIndex]
  const name = draft.name.trim() || defaultAccountName(draft.bank, draft.kind)
  const canNext = {
    bank: draft.bank.trim() !== '',
    kind: true,
    balance: balance.amount !== null,
    creditLimit: creditLimit.amount !== null,
    limit: true,
  }[step]

  const patch = (change: Partial<Draft>) => setDraft((current) => ({ ...current, ...change }))

  const pickBank = (preset: PresetBank) => patch({ bank: preset.bank, color: preset.color })

  const pickKind = (kind: AccountKind) => {
    if ((kind === 'CREDIT') !== (draft.kind === 'CREDIT')) balance.set('')
    patch({ kind, monthlyLimit: kind === 'DEPOSIT' ? null : draft.monthlyLimit })
  }

  const inputOf = (): AccountInput => ({
    name,
    bank: draft.bank.trim(),
    kind: draft.kind,
    color: draft.color,
    ownerId: draft.ownerId,
    initialBalance: initialBalanceOf(draft.kind, balance.amount ?? '0'),
    creditLimit: draft.kind === 'CREDIT' && Number(creditLimit.amount) > 0 ? creditLimit.amount : null,
  })

  const finish = async () => {
    const created = await submit.run(() => createAccount(groupId, inputOf()), strings.saveFailed)
    if (!created.ok) return
    const known = new Set(banks.flatMap((bank) => bank.accounts.map((account) => account.id)))
    const createdId = created.value.accounts.find((account) => !known.has(account.id))?.id
    const limited = draft.monthlyLimit !== null && createdId !== undefined
      ? await submit.run(() => setAccountLimit(groupId, createdId, draft.monthlyLimit), strings.saveFailed)
      : null
    playHaptic('coinDrop')
    setPouring(true)
    if (!prefersLessMotion()) await wait(POUR_MS)
    onDone({
      overview: limited?.ok ? limited.value : created.value,
      toast: accountToast(limited && !limited.ok ? strings.accountCreatedNoLimit : strings.accountAddedTo(draft.bank.trim()), 'saved', name),
      createdId,
    })
  }

  const next = () => (stepIndex === steps.length - 1 ? void finish() : setStepIndex(stepIndex + 1))

  const back = (close: () => void) => (stepIndex === 0 ? close() : setStepIndex(stepIndex - 1))

  return { steps, step, stepIndex, draft, name, balance, creditLimit, canNext, pouring, pending: submit.pending, error: submit.error, patch, pickBank, pickKind, next, back }
}

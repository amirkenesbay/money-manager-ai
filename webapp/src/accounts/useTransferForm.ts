import { useState } from 'react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { serverMessage } from '../api/client'
import { formatMoney, toIsoDate } from '../format'
import { amountOfExpression } from '../operation/calc'
import { strings } from '../strings'
import { playHaptic, selectionTick } from '../telegram/haptics'
import { prefersLessMotion } from '../ui/motion'
import { createTransfer } from './accountsApi'
import { useAmountText } from './useAmountText'

const SEND_MS = 700

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export interface TransferStart {
  fromId: string | null
  toId: string | null
  amount: string
}

export function useTransferForm({ group, language, overview, start, onDone }: {
  group: Group
  language: string
  overview: AccountsOverview
  start: TransferStart
  onDone: (detail: string) => void
}) {
  const list = overview.accounts
  const [fromId, setFromId] = useState<string | null>(() => start.fromId ?? overview.lastUsedAccountId ?? list[0]?.id ?? null)
  const [toId, setToId] = useState<string | null>(() => (start.toId !== fromId ? start.toId : null) ?? list.find((account) => account.id !== fromId)?.id ?? null)
  const [date, setDate] = useState(() => toIsoDate(new Date()))
  const [note, setNote] = useState('')
  const [swaps, setSwaps] = useState(0)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const entry = useAmountText(start.amount)
  const from = list.find((account) => account.id === fromId) ?? null
  const to = list.find((account) => account.id === toId) ?? null
  const amount = amountOfExpression(entry.text)
  const money = (value: number | string) => formatMoney(String(value), group.currency, language)

  const swap = () => {
    selectionTick()
    setFromId(toId)
    setToId(fromId)
    setSwaps((count) => count + 1)
  }

  const pickFrom = (account: Account) => {
    setFromId(account.id)
    if (account.id === toId) setToId(fromId)
  }

  const pickTo = (account: Account) => setToId(account.id)

  const save = async () => {
    if (!from || !to || amount === null) return
    setSaving(true)
    setError(null)
    try {
      await createTransfer(group.id, { fromAccountId: from.id, toAccountId: to.id, amount, date, note: note.trim() || null })
    } catch (failure) {
      setError(serverMessage(failure) ?? strings.saveFailed)
      setSaving(false)
      return
    }
    playHaptic('liquidMerge')
    setSending(true)
    if (!prefersLessMotion()) await wait(SEND_MS)
    onDone(`${from.name} → ${to.name}, ${money(amount)}`)
  }

  return { list, from, to, fromId, toId, entry, amount, date, note, swaps, saving, sending, error, money, swap, pickFrom, pickTo, setDate, setNote, save }
}

export type TransferForm = ReturnType<typeof useTransferForm>

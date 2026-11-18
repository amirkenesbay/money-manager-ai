import { useState } from 'react'
import type { Currency, Group, Operation } from '../api/types'
import { amountOfExpression } from './calc'
import { convertAmount, type RateChoice, rememberedRate, rememberRate } from './foreign'
import { startingCurrency, startingRate } from './formStart'
import { useExchangeRate } from './useExchangeRate'

export function useEntryAmount({ group, operation, initialAmount, initialCurrency, date }: {
  group: Group
  operation: Operation | null
  initialAmount?: string
  initialCurrency?: Currency
  date: string
}) {
  const [amountText, setAmountText] = useState(operation ? operation.original?.amount ?? operation.amount : initialAmount ?? '')
  const [currency, setCurrency] = useState<Currency>(() => initialCurrency ?? startingCurrency(group, operation))
  const [rateChoice, setRateChoice] = useState<RateChoice | null>(() => startingRate(group.id, operation, initialCurrency ?? startingCurrency(group, operation)))
  const typedAmount = amountOfExpression(amountText)
  const foreign = currency !== group.currency
  const officialRate = useExchangeRate(currency, group.currency, date, rateChoice === null)
  const officialValue = officialRate.status === 'ready' && officialRate.data ? Number(officialRate.data.rate) : null
  const rate = foreign ? rateChoice?.value ?? officialValue : 1
  const amount = typedAmount === null || rate === null ? null : foreign ? convertAmount(typedAmount, rate) : typedAmount

  const pickCurrency = (picked: Currency) => {
    setCurrency(picked)
    const remembered = rememberedRate(group.id, picked)
    setRateChoice(remembered === null ? null : { value: remembered, custom: true })
  }

  const chooseRate = (value: number | null, remember: boolean) => {
    if (value !== null) setRateChoice({ value, custom: true })
    rememberRate(group.id, currency, remember ? value : null)
  }

  const dropOfficialRate = () => {
    if (rateChoice && !rateChoice.custom) setRateChoice(null)
  }

  return {
    amountText,
    setAmountText,
    currency,
    rateChoice,
    typedAmount,
    foreign,
    rateLoading: officialRate.status === 'loading',
    rate,
    amount,
    pickCurrency,
    chooseRate,
    dropOfficialRate,
    resetRate: () => setRateChoice(null),
  }
}

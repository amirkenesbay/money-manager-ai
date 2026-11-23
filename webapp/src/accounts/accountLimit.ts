import type { Account, Currency } from '../api/types'
import { type BudgetTone, budgetTone } from '../budgets/budgetTone'
import { formatMoney, NEGATIVE_SIGN } from '../format'
import { strings } from '../strings'

const PERCENT = 100

export interface AccountLimit {
  limit: number
  spent: number
  remaining: number
  share: number
  tone: BudgetTone
}

export interface LimitedAccount {
  account: Account
  limit: AccountLimit
}

export function limitState(limit: number, spent: number): AccountLimit {
  const share = spent / limit
  return { limit, spent, remaining: limit - spent, share, tone: budgetTone(share * PERCENT) }
}

export function limitOf(account: Account): AccountLimit | null {
  if (!account.monthlyLimit || Number(account.monthlyLimit) <= 0) return null
  return limitState(Number(account.monthlyLimit), Number(account.monthSpent))
}

export function tightestLimit(accounts: Account[]): LimitedAccount | null {
  return accounts
    .flatMap((account) => {
      const limit = limitOf(account)
      return limit ? [{ account, limit }] : []
    })
    .reduce<LimitedAccount | null>((tightest, candidate) => (!tightest || candidate.limit.share > tightest.limit.share ? candidate : tightest), null)
}

const moneyOf = (value: number, currency: Currency, language: string): string => formatMoney(String(Math.abs(value)), currency, language)

export function limitRowNote(limit: AccountLimit, currency: Currency, language: string): string {
  if (limit.tone === 'over') return strings.limitOver(moneyOf(limit.remaining, currency, language))
  return strings.limitLeft(moneyOf(limit.remaining, currency, language))
}

export interface LimitChip {
  name: string | null
  value: string
}

export function limitChip({ account, limit }: LimitedAccount, named: boolean, currency: Currency, language: string): LimitChip {
  const money = moneyOf(limit.remaining, currency, language)
  const over = limit.tone === 'over'
  if (!named) return { name: null, value: over ? strings.limitOver(money) : strings.limitLeft(money) }
  return { name: strings.limitChipName(account.name), value: over ? `${NEGATIVE_SIGN}${money}` : money }
}

export interface LimitLine {
  text: string
  tone: BudgetTone
}

export function limitLinesOf(account: Account, currency: Currency, language: string): LimitLine[] {
  const limit = limitOf(account)
  const lines: LimitLine[] = []
  if (limit) {
    const text = limit.tone === 'over' ? limitRowNote(limit, currency, language) : strings.limitLeftOf(moneyOf(limit.remaining, currency, language), moneyOf(limit.limit, currency, language))
    lines.push({ text, tone: limit.tone })
  }
  if (account.creditLimit !== null) lines.push({ text: strings.accountCreditLimitLine(moneyOf(Number(account.creditLimit), currency, language)), tone: 'ok' })
  return lines
}

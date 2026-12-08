import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AccountsOverview } from '../../api/types'
import { formatNumber } from '../../format'
import { strings } from '../../strings'
import { account, group } from '../../test/fixtures'
import { banksOf } from '../accountLook'
import { createAccount, setAccountLimit } from '../accountsApi'
import { NewAccountFlow } from './NewAccountFlow'

vi.mock('../accountsApi', () => ({ createAccount: vi.fn(), setAccountLimit: vi.fn() }))

const LANGUAGE = 'ru'
const existing = account()
const created = account({ id: 'acc-new', name: 'Kaspi Депозит', kind: 'DEPOSIT' })
const overview = (...accounts: ReturnType<typeof account>[]): AccountsOverview => ({ accounts, total: '0', unassigned: '0', lastUsedAccountId: null })

const renderFlow = (initialBank: string | null = 'Kaspi') => {
  const onDone = vi.fn()
  render(<NewAccountFlow groupId={group().id} banks={banksOf([existing])} owners={null} currency="KZT" language={LANGUAGE} initialBank={initialBank} onDone={onDone} onClose={vi.fn()} />)
  return onDone
}

const press = async (...keys: string[]) => {
  for (const key of keys) await userEvent.click(screen.getByRole('button', { name: key }))
}

describe('NewAccountFlow', () => {
  beforeEach(() => vi.resetAllMocks())

  it('adds a deposit in three taps without asking for a monthly limit', async () => {
    vi.mocked(createAccount).mockResolvedValue(overview(existing, created))
    const onDone = renderFlow()

    await userEvent.click(screen.getByRole('radio', { name: new RegExp(strings.accountKind('DEPOSIT')) }))
    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    await press('5', '000')
    await userEvent.click(screen.getByRole('button', { name: strings.accountAddTo('Kaspi') }))

    expect(createAccount).toHaveBeenCalledWith(group().id, expect.objectContaining({ bank: 'Kaspi', kind: 'DEPOSIT', initialBalance: '5000', name: 'Kaspi Депозит', creditLimit: null }))
    expect(setAccountLimit).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ toast: { title: strings.accountAddedTo('Kaspi'), subject: { kind: 'wallet', label: 'Kaspi Депозит', change: 'saved' } }, createdId: 'acc-new' })))
  })

  it('saves the chosen monthly limit on the new card', async () => {
    const card = account({ id: 'acc-new', name: 'Kaspi Карта' })
    vi.mocked(createAccount).mockResolvedValue(overview(existing, card))
    vi.mocked(setAccountLimit).mockResolvedValue(overview(existing, { ...card, monthlyLimit: '100000' }))
    const onDone = renderFlow()

    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    await userEvent.click(screen.getByRole('radio', { name: formatNumber('100000', LANGUAGE) }))
    await userEvent.click(screen.getByRole('button', { name: strings.accountAddTo('Kaspi') }))

    await vi.waitFor(() => expect(setAccountLimit).toHaveBeenCalledWith(group().id, 'acc-new', 100000))
    await vi.waitFor(() => expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ toast: { title: strings.accountAddedTo('Kaspi'), subject: { kind: 'wallet', label: 'Kaspi Карта', change: 'saved' } } })))
  })

  it('asks for the debt and the credit limit on a credit card and stores the debt as negative', async () => {
    vi.mocked(createAccount).mockResolvedValue(overview(existing, account({ id: 'acc-new', kind: 'CREDIT' })))
    renderFlow()

    await userEvent.click(screen.getByRole('radio', { name: new RegExp(strings.accountKind('CREDIT')) }))
    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    expect(screen.getByText(strings.accountNewDebtQuestion)).toBeInTheDocument()
    await press('4', '5', '000')
    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    expect(screen.getByText(strings.accountNewCreditLimitQuestion)).toBeInTheDocument()
    await press('3', '0', '0', '000')
    await userEvent.click(screen.getByRole('button', { name: strings.accountNext }))
    await userEvent.click(screen.getByRole('button', { name: strings.accountAddTo('Kaspi') }))

    expect(createAccount).toHaveBeenCalledWith(group().id, expect.objectContaining({ kind: 'CREDIT', initialBalance: '-45000', creditLimit: '300000' }))
  })

  it('starts with the bank step when no bank is given', () => {
    renderFlow(null)

    expect(screen.getByText(strings.accountNewBankQuestion)).toBeInTheDocument()
  })
})

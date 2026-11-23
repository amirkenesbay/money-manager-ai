import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { AccountsOverview } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { account } from '../test/fixtures'
import { asRendered } from '../test/text'
import { banksOf } from './accountLook'
import { AccountsHero } from './AccountsHero'
import { BankCard } from './BankCard'

const LANGUAGE = 'ru'
const money = (value: number | string) => formatMoney(String(value), 'KZT', LANGUAGE)
const gold = account({ monthlyLimit: '100000', monthSpent: '82000' })
const deposit = account({ id: 'acc-deposit', name: 'Подушка', kind: 'DEPOSIT', balance: '900000' })
const credit = account({ id: 'acc-red', name: 'Kaspi Red', kind: 'CREDIT', balance: '-45000', creditLimit: '300000' })
const overview = (accounts: ReturnType<typeof account>[], unassigned = '0'): AccountsOverview => ({ accounts, total: '1000000', unassigned, lastUsedAccountId: null })

const renderHero = (data: AccountsOverview) => render(<AccountsHero overview={data} banks={banksOf(data.accounts)} shared={false} currency="KZT" language={LANGUAGE} money={money} />)

describe('AccountsHero', () => {
  it('shows the card balance and the debt next to the total', () => {
    renderHero(overview([gold, credit]))

    expect(screen.getByText(strings.accountsAvailable)).toBeInTheDocument()
    expect(screen.getByText(asRendered(money(45000)))).toBeInTheDocument()
    expect(screen.getByText(strings.accountsDebt)).toBeInTheDocument()
  })

  it('hides the debt, deposit and outside-accounts chips when there is nothing to show', () => {
    renderHero(overview([gold]))

    expect(screen.queryByText(strings.accountsDebt)).not.toBeInTheDocument()
    expect(screen.queryByText(strings.accountsDeposits)).not.toBeInTheDocument()
    expect(screen.queryByText(strings.accountsUnassigned)).not.toBeInTheDocument()
  })

  it('shows what sits outside the accounts', () => {
    renderHero(overview([gold, deposit], '78750'))

    expect(screen.getByText(strings.accountsUnassigned)).toBeInTheDocument()
    expect(screen.getByText(strings.accountsDeposits)).toBeInTheDocument()
  })

  it('names every bank in the legend', () => {
    renderHero(overview([gold, account({ id: 'acc-halyk', bank: 'Halyk', color: 'GREEN' })]))

    expect(screen.getByText('Kaspi')).toBeInTheDocument()
    expect(screen.getByText('Halyk')).toBeInTheDocument()
  })
})

describe('BankCard', () => {
  const [bank] = banksOf([gold, deposit])

  it('lists every account of the bank as a chip', () => {
    render(<BankCard bank={bank} owners={null} currency="KZT" language={LANGUAGE} onOpen={vi.fn()} />)

    expect(screen.getByText('Kaspi Gold')).toBeInTheDocument()
    expect(screen.getByText('Подушка')).toBeInTheDocument()
  })

  it('draws a ring on the logo and on the limited account chip', () => {
    const { container } = render(<BankCard bank={bank} owners={null} currency="KZT" language={LANGUAGE} onOpen={vi.fn()} />)

    expect(container.querySelectorAll('circle')).toHaveLength(4)
  })

  it('opens the bank on tap', async () => {
    const onOpen = vi.fn()
    render(<BankCard bank={bank} owners={null} currency="KZT" language={LANGUAGE} onOpen={onOpen} />)

    await userEvent.click(screen.getByRole('button'))

    expect(onOpen).toHaveBeenCalled()
  })
})

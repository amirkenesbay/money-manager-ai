import { DndContext } from '@dnd-kit/core'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { banksOf } from '../accounts/accountLook'
import type { Account } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { operation } from '../test/fixtures'
import { AccountDock } from './AccountDock'

const LANGUAGE = 'ru'

const account = (overrides: Partial<Account>): Account => ({
  id: 'acc-kaspi', name: 'Kaspi Gold', bank: 'Kaspi', kind: 'CARD', color: 'RED', ownerId: null, initialBalance: '0', creditLimit: null, balance: '100000', monthlyLimit: null, monthSpent: '0', previousMonthSpent: '0', ...overrides,
})

const BANKS = banksOf([account({}), account({ id: 'acc-cash', name: 'Наличные', bank: 'Наличные', color: 'ORANGE', balance: '53000' })])

describe('AccountDock', () => {
  it('offers every bank and marks the one the operation already uses', () => {
    render(<DndContext><AccountDock banks={BANKS} operation={operation({ accountId: 'acc-kaspi' })} currency="KZT" language={LANGUAGE} /></DndContext>)

    const dock = screen.getByRole('group', { name: strings.moveToAccount })
    expect(within(dock).getByText('Kaspi').parentElement).toHaveAttribute('data-current')
    expect(within(dock).getByText(strings.accountCurrent)).toBeInTheDocument()
    expect(within(dock).getByText(formatMoney('53000', 'KZT', LANGUAGE).replace(/\s/g, ' '))).toBeInTheDocument()
  })
})

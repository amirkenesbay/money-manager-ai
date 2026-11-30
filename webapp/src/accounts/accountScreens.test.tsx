import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchRecentOperations } from '../dashboard/dashboardApi'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { account, group } from '../test/fixtures'
import { asRendered } from '../test/text'
import { AccountScreen } from './AccountScreen'
import { banksOf } from './accountLook'
import { BankScreen } from './BankScreen'

vi.mock('../dashboard/dashboardApi', () => ({ fetchRecentOperations: vi.fn() }))

const LANGUAGE = 'ru'
const ME = 1
const OTHER_MEMBER = 8
const gold = account({ monthlyLimit: '100000', monthSpent: '82000', balance: '487500' })
const cushion = account({ id: 'acc-cushion', name: 'Подушка', kind: 'DEPOSIT', balance: '900000' })

describe('AccountScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchRecentOperations).mockResolvedValue({ items: [], total: 0 } as never)
  })

  const renderScreen = () => {
    const handlers = { onBack: vi.fn(), onTransfer: vi.fn(), onReconcile: vi.fn(), onChanged: vi.fn() }
    render(<AccountScreen group={group()} account={gold} banks={banksOf([gold, cushion])} owners={null} language={LANGUAGE} {...handlers} />)
    return handlers
  }

  it('shows the balance and what is left of the monthly limit', () => {
    renderScreen()

    expect(screen.getByText(asRendered(strings.limitLeftOf(formatMoney('18000', 'KZT', LANGUAGE), formatMoney('100000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('offers only a transfer on another member\'s account', () => {
    const theirs = account({ ownerId: OTHER_MEMBER })
    const owners = { userId: ME, members: [{ userId: ME, name: 'Dev', isOwner: false }, { userId: OTHER_MEMBER, name: 'Данияр', isOwner: false }] }
    render(<AccountScreen group={group({ type: 'SHARED', isOwner: false })} account={theirs} banks={banksOf([theirs])} owners={owners} language={LANGUAGE}
      onBack={vi.fn()} onTransfer={vi.fn()} onReconcile={vi.fn()} onChanged={vi.fn()} />)

    expect(screen.getByRole('button', { name: strings.accountTransfer })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.accountEdit })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.accountLimitLabel })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.accountReconcileShort })).not.toBeInTheDocument()
  })

  it('starts a transfer from this account', async () => {
    const { onTransfer } = renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountTransfer }))

    expect(onTransfer).toHaveBeenCalledWith('acc-kaspi')
  })

  it('reconciles only this account', async () => {
    const { onReconcile } = renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountReconcileShort }))

    expect(onReconcile).toHaveBeenCalledWith([gold])
  })

  it('opens the limit keypad', async () => {
    renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountLimitLabel }))

    expect(screen.getByRole('dialog', { name: strings.limitScreenTitle('Kaspi Gold') })).toBeInTheDocument()
  })

  it('opens the editor with rename and delete', async () => {
    renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountEdit }))

    expect(screen.getByRole('dialog', { name: strings.accountEditTitle })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: strings.accountDelete })).toBeInTheDocument()
  })
})

describe('BankScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchRecentOperations).mockResolvedValue({ items: [], total: 0 } as never)
  })

  const renderScreen = () => {
    const banks = banksOf([gold, cushion])
    const handlers = { onBack: vi.fn(), onOpenAccount: vi.fn(), onTransfer: vi.fn(), onReconcile: vi.fn(), onChanged: vi.fn() }
    render(<BankScreen group={group()} bank={banks[0]} banks={banks} freshId={null} owners={null} language={LANGUAGE} {...handlers} />)
    return handlers
  }

  it('opens the account that was tapped', async () => {
    const { onOpenAccount } = renderScreen()

    await userEvent.click(screen.getByRole('button', { name: /Подушка/ }))

    expect(onOpenAccount).toHaveBeenCalledWith('acc-cushion')
  })

  it('reconciles the whole bank', async () => {
    const { onReconcile } = renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountReconcile('Kaspi') }))

    expect(onReconcile).toHaveBeenCalledWith([gold, cushion])
  })

  it('adds another account into this bank', async () => {
    renderScreen()

    await userEvent.click(screen.getByRole('button', { name: strings.accountMoreIn('Kaspi') }))

    expect(screen.getByRole('dialog', { name: strings.accountAddTo('Kaspi') })).toBeInTheDocument()
  })
})

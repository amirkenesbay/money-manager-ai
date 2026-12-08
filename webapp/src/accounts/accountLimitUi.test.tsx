import { DndContext } from '@dnd-kit/core'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { account, group, operation } from '../test/fixtures'
import { asRendered } from '../test/text'
import { AccountCarousel } from './AccountCarousel'
import { AccountLimitNote } from './AccountLimitNote'
import { AccountRow } from './AccountRow'
import { AccountSheet } from './AccountSheet'
import { banksOf } from './accountLook'
import { setAccountLimit } from './accountsApi'

vi.mock('./accountsApi', () => ({ setAccountLimit: vi.fn(), createAccount: vi.fn(), updateAccount: vi.fn(), deleteAccount: vi.fn() }))

const LANGUAGE = 'ru'
const money = (value: string) => asRendered(formatMoney(value, 'KZT', LANGUAGE))
const kaspi = (overrides = {}) => account({ monthlyLimit: '100000', monthSpent: '82000', previousMonthSpent: '64000', ...overrides })

describe('AccountRow with a limit', () => {
  it('shows what is left and draws the ring', () => {
    const { container } = render(<AccountRow account={kaspi()} currency="KZT" language={LANGUAGE} onClick={vi.fn()} />)

    expect(screen.getByText(asRendered(strings.limitLeft(formatMoney('18000', 'KZT', LANGUAGE))))).toBeInTheDocument()
    expect(container.querySelectorAll('circle')).toHaveLength(2)
  })

  it('shows the overrun past the limit', () => {
    render(<AccountRow account={kaspi({ monthSpent: '112000' })} currency="KZT" language={LANGUAGE} onClick={vi.fn()} />)

    expect(screen.getByText(asRendered(strings.limitOver(formatMoney('12000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('stays plain without a limit', () => {
    const { container } = render(<AccountRow account={account()} currency="KZT" language={LANGUAGE} onClick={vi.fn()} />)

    expect(container.querySelectorAll('circle')).toHaveLength(0)
  })
})

describe('AccountLimitNote', () => {
  it('tells what is left after the expense being typed', () => {
    render(<AccountLimitNote account={kaspi()} amount="10000" editing={null} currency="KZT" language={LANGUAGE} />)

    expect(screen.getByText(asRendered(strings.limitNoteLeft('Kaspi Gold', formatMoney('8000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('warns when the expense goes over the limit', () => {
    render(<AccountLimitNote account={kaspi()} amount="25000" editing={null} currency="KZT" language={LANGUAGE} />)

    expect(screen.getByText(asRendered(strings.limitNoteOver('Kaspi Gold', formatMoney('7000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('does not count the edited operation twice', () => {
    const editing = operation({ type: 'EXPENSE', amount: '10000', accountId: 'acc-kaspi' })
    render(<AccountLimitNote account={kaspi()} amount="10000" editing={editing} currency="KZT" language={LANGUAGE} />)

    expect(screen.getByText(asRendered(strings.limitNoteLeft('Kaspi Gold', formatMoney('18000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('renders nothing for an account without a limit', () => {
    const { container } = render(<AccountLimitNote account={account()} amount="10000" editing={null} currency="KZT" language={LANGUAGE} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('AccountSheet limit', () => {
  beforeEach(() => vi.resetAllMocks())

  const renderSheet = (onDone = vi.fn()) => {
    const existing = kaspi()
    render(<AccountSheet groupId={group().id} banks={banksOf([existing])} owners={null} account={existing} currency="KZT" language={LANGUAGE} onDone={onDone} onClose={vi.fn()} />)
    return onDone
  }

  it('opens the amount screen with last month hint and saves the limit', async () => {
    vi.mocked(setAccountLimit).mockResolvedValue({ accounts: [], total: '0', unassigned: '0', lastUsedAccountId: null })
    const onDone = renderSheet()

    await userEvent.click(screen.getByRole('button', { name: new RegExp(strings.limitMonthly) }))
    expect(screen.getByRole('dialog', { name: strings.limitScreenTitle('Kaspi Gold') })).toBeInTheDocument()
    expect(screen.getByText(asRendered(strings.limitPreviousMonth(formatMoney('64000', 'KZT', LANGUAGE))))).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: strings.accountDone }))

    expect(setAccountLimit).toHaveBeenCalledWith(group().id, 'acc-kaspi', 100000)
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ toast: { title: strings.limitSaved, subject: { kind: 'wallet', label: 'Kaspi Gold', change: 'saved' } } }))
  })

  it('removes the limit', async () => {
    vi.mocked(setAccountLimit).mockResolvedValue({ accounts: [], total: '0', unassigned: '0', lastUsedAccountId: null })
    const onDone = renderSheet()

    await userEvent.click(screen.getByRole('button', { name: strings.limitRemove }))

    expect(setAccountLimit).toHaveBeenCalledWith(group().id, 'acc-kaspi', null)
    expect(onDone).toHaveBeenCalledWith(expect.objectContaining({ toast: { title: strings.limitRemoved, subject: { kind: 'wallet', label: 'Kaspi Gold', change: 'deleted' } } }))
  })

  it('lists the month spending read-only', () => {
    renderSheet()

    expect(screen.getByText(money('82000'))).toBeInTheDocument()
  })
})

describe('AccountCarousel limit chip', () => {
  const renderCarousel = (accounts: ReturnType<typeof account>[]) => render(
    <DndContext>
      <AccountCarousel banks={banksOf(accounts)} total={0} active={1} currency="KZT" language={LANGUAGE} onSelect={vi.fn()} onOpen={vi.fn()} />
    </DndContext>,
  )

  it('shows only what is left for a single-account bank', () => {
    renderCarousel([kaspi()])

    expect(screen.getByText(asRendered(strings.limitLeft(formatMoney('18000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('names the account for a multi-account bank', () => {
    renderCarousel([kaspi(), account({ id: 'acc-deposit', name: 'Подушка', kind: 'DEPOSIT', monthlyLimit: '50000', monthSpent: '20000' })])

    expect(screen.getByText(strings.limitChipName('Kaspi Gold'))).toBeInTheDocument()
    expect(screen.getByText(asRendered(formatMoney('18000', 'KZT', LANGUAGE)))).toBeInTheDocument()
  })

  it('says how far past the limit the account went', () => {
    renderCarousel([kaspi({ monthSpent: '112000' })])

    expect(screen.getByText(asRendered(strings.limitOver(formatMoney('12000', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })
})

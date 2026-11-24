import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { formatNumber, formatMoney } from '../format'
import { strings } from '../strings'
import { account, group } from '../test/fixtures'
import { asRendered } from '../test/text'
import { createTransfer, fetchAccounts } from './accountsApi'
import { TransferScreen } from './TransferScreen'
import { rememberAccounts } from './useAccounts'

vi.mock('./accountsApi', () => ({ createTransfer: vi.fn(), fetchAccounts: vi.fn() }))
vi.mock('../groups/groupsApi', () => ({ fetchMembers: vi.fn() }))

const LANGUAGE = 'ru'
const gold = account({ balance: '487500' })
const cushion = account({ id: 'acc-cushion', name: 'Подушка', kind: 'DEPOSIT', balance: '900000' })

describe('TransferScreen', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchAccounts).mockResolvedValue({ accounts: [gold, cushion], total: '0', unassigned: '0', lastUsedAccountId: null })
    vi.mocked(createTransfer).mockResolvedValue({} as never)
  })

  it('fills the amount from a quick chip, shows both balances after and sends', async () => {
    const onDone = vi.fn()
    render(<TransferScreen group={group()} userId={1} language={LANGUAGE} initialFromId="acc-kaspi" initialAmount="" onBack={vi.fn()} onExit={vi.fn()} onDone={onDone} />)

    await userEvent.click(await screen.findByRole('button', { name: formatNumber('10000', LANGUAGE) }))

    expect(screen.getByText(asRendered(strings.accountWillBe(formatMoney('477500', 'KZT', LANGUAGE))))).toBeInTheDocument()
    expect(screen.getByText(asRendered(strings.accountWillBe(formatMoney('910000', 'KZT', LANGUAGE))))).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: new RegExp(`^${strings.accountTransferButton}\\s.*10`) }))

    await waitFor(() => expect(createTransfer).toHaveBeenCalledWith(group().id, expect.objectContaining({ fromAccountId: 'acc-kaspi', toAccountId: 'acc-cushion', amount: '10000' })))
    await waitFor(() => expect(onDone).toHaveBeenCalled())
  })

  it('knows an account that was created a moment ago', async () => {
    rememberAccounts(group().id, { accounts: [gold, cushion], total: '0', unassigned: '0', lastUsedAccountId: null })
    vi.mocked(fetchAccounts).mockReturnValue(new Promise(() => undefined))
    render(<TransferScreen group={group()} userId={1} language={LANGUAGE} initialFromId="acc-kaspi" initialAmount="" onBack={vi.fn()} onExit={vi.fn()} onDone={vi.fn()} />)

    expect(await screen.findByText('Подушка')).toBeInTheDocument()
    expect(screen.queryByText(strings.accountPick)).not.toBeInTheDocument()
  })

  it('asks to pick a destination instead of repeating its title and keeps sending disabled', async () => {
    vi.mocked(fetchAccounts).mockResolvedValue({ accounts: [gold], total: '0', unassigned: '0', lastUsedAccountId: null })
    render(<TransferScreen group={group()} userId={1} language={LANGUAGE} initialFromId="acc-kaspi" initialAmount="5000" onBack={vi.fn()} onExit={vi.fn()} onDone={vi.fn()} />)

    expect(await screen.findByText(strings.accountPick)).toBeInTheDocument()
    expect(screen.getAllByText(strings.accountTo)).toHaveLength(1)
    expect(screen.getByRole('button', { name: new RegExp(`^${strings.accountTransferButton}`) })).toBeDisabled()
  })
})

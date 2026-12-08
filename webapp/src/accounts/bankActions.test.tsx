import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { account, group } from '../test/fixtures'
import { confirmBySlide } from '../test/slide'
import { AccountSheet } from './AccountSheet'
import { banksOf } from './accountLook'
import { deleteAccount, deleteBank, renameBank, updateAccount } from './accountsApi'
import { DeleteBankSheet, RenameBankSheet } from './BankSheets'

vi.mock('./accountsApi', () => ({ deleteAccount: vi.fn(), updateAccount: vi.fn(), deleteBank: vi.fn(), renameBank: vi.fn(), setAccountLimit: vi.fn(), createAccount: vi.fn() }))

const OVERVIEW = { accounts: [], total: '0', unassigned: '0', lastUsedAccountId: null }
const kaspi = account()
const bank = banksOf([kaspi, account({ id: 'acc-2', name: 'Депозит' })])[0]

describe('account delete', () => {
  beforeEach(() => vi.resetAllMocks())

  it('asks first and deletes only after the slide', async () => {
    vi.mocked(deleteAccount).mockResolvedValue(undefined)
    const onDone = vi.fn()
    render(<AccountSheet groupId={group().id} banks={banksOf([kaspi])} owners={null} account={kaspi} currency="KZT" language="ru" onDone={onDone} onClose={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: strings.accountDelete }))
    expect(deleteAccount).not.toHaveBeenCalled()
    expect(screen.getByText(strings.accountDeleteHint)).toBeInTheDocument()
    await confirmBySlide(screen.getByRole('dialog', { name: strings.accountDelete }), strings.delete)

    expect(deleteAccount).toHaveBeenCalledWith(group().id, kaspi.id)
    expect(onDone).toHaveBeenCalledWith({ overview: null, toast: { title: strings.accountDeleted, subject: { kind: 'wallet', label: kaspi.name, change: 'deleted' } } })
    expect(updateAccount).not.toHaveBeenCalled()
  })
})

describe('bank sheets', () => {
  beforeEach(() => vi.resetAllMocks())

  it('deletes the whole bank after confirmation', async () => {
    vi.mocked(deleteBank).mockResolvedValue(undefined)
    const onDone = vi.fn()
    render(<DeleteBankSheet groupId="g1" bank={bank} onDone={onDone} onClose={vi.fn()} />)

    expect(screen.getByRole('heading', { name: strings.bankDeleteTitle(bank.name, strings.accountsCount(2)) })).toBeInTheDocument()
    await confirmBySlide(screen.getByRole('dialog'), strings.delete)

    expect(deleteBank).toHaveBeenCalledWith('g1', bank.name)
    expect(onDone).toHaveBeenCalledWith({ overview: null, toast: { title: strings.bankDeleted, subject: { kind: 'wallet', label: bank.name, change: 'deleted' } } })
  })

  it('renames the bank and passes the new overview on', async () => {
    vi.mocked(renameBank).mockResolvedValue(OVERVIEW)
    const onDone = vi.fn()
    render(<RenameBankSheet groupId="g1" bank={bank} onDone={onDone} onClose={vi.fn()} />)
    const save = screen.getByRole('button', { name: strings.save })
    expect(save).toBeDisabled()

    await userEvent.clear(screen.getByLabelText(strings.accountNameLabel))
    await userEvent.type(screen.getByLabelText(strings.accountNameLabel), '  Halyk ')
    await userEvent.click(save)

    expect(renameBank).toHaveBeenCalledWith('g1', bank.name, 'Halyk')
    expect(onDone).toHaveBeenCalledWith({ overview: OVERVIEW, toast: { title: strings.bankRenamed, subject: { kind: 'wallet', label: 'Halyk', change: 'changed' } } })
  })
})

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AccountsOverview } from '../api/types'
import { strings } from '../strings'
import { account, group } from '../test/fixtures'
import { reconcileAccount } from './accountsApi'
import { ReconcileSummary } from './ReconcileSummary'

vi.mock('./accountsApi', () => ({ reconcileAccount: vi.fn() }))

const LANGUAGE = 'ru'
const gold = account({ balance: '350000' })
const cushion = account({ id: 'acc-cushion', name: 'Подушка', balance: '100000' })
const fixed: AccountsOverview = { accounts: [], total: '0', unassigned: '0', lastUsedAccountId: null }

const renderSummary = (actual: Record<string, number>) => {
  const onFinished = vi.fn()
  render(<ReconcileSummary group={group()} place={null} accounts={[gold, cushion]} actual={actual} language={LANGUAGE} money={String} onBack={vi.fn()} onRecord={vi.fn()} onFinished={onFinished} />)
  return onFinished
}

describe('ReconcileSummary', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(reconcileAccount).mockResolvedValue(fixed)
  })

  it('does not claim anything was fixed before a choice is made', () => {
    renderSummary({ 'acc-kaspi': 340000 })

    expect(screen.queryByText(strings.accountFixedCount(1))).not.toBeInTheDocument()
  })

  it('moves every unresolved difference to untracked when done is pressed', async () => {
    const onFinished = renderSummary({ 'acc-kaspi': 340000, 'acc-cushion': 90000 })

    await userEvent.click(screen.getByRole('button', { name: strings.accountDone }))

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(fixed))
    expect(reconcileAccount).toHaveBeenCalledWith(group().id, 'acc-kaspi', '340000')
    expect(reconcileAccount).toHaveBeenCalledWith(group().id, 'acc-cushion', '90000')
  })

  it('keeps a difference that was already settled by choice', async () => {
    const onFinished = renderSummary({ 'acc-kaspi': 340000, 'acc-cushion': 90000 })

    await userEvent.click(screen.getAllByRole('button', { name: strings.accountToUntracked })[0])
    await screen.findByText(strings.accountFixedCount(1))
    await userEvent.click(screen.getByRole('button', { name: strings.accountDone }))

    await waitFor(() => expect(onFinished).toHaveBeenCalled())
    expect(reconcileAccount).toHaveBeenCalledTimes(2)
  })

  it('stays open when saving fails', async () => {
    vi.mocked(reconcileAccount).mockRejectedValue(new Error('down'))
    const onFinished = renderSummary({ 'acc-kaspi': 340000 })

    await userEvent.click(screen.getByRole('button', { name: strings.accountDone }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(onFinished).not.toHaveBeenCalled()
  })
})

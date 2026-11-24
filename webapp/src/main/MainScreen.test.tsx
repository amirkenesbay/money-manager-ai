import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from '../api/client'
import { formatDayLabel, formatMoney, formatSignedMoney } from '../format'
import { strings } from '../strings'
import { asRendered } from '../test/text'
import { balance, category, FAMILY_GROUP_ID, group, me, operation, operationsPage, PERSONAL_GROUP_ID, reminder, summary } from '../test/fixtures'
import { MainScreen } from './MainScreen'
import { fetchCategories } from '../categories/categoriesApi'
import { fetchBalance, fetchMonthSummary, fetchRecentOperations } from '../dashboard/dashboardApi'
import { activateGroup, createGroup, fetchBans, fetchGroups, fetchInvite, fetchMembers } from '../groups/groupsApi'
import { fetchReminders } from '../reminders/remindersApi'
import { createOperation, deleteOperation, fetchOperation, fetchOperations } from '../operations/operationsApi'
import { markHintSeen } from '../me/meApi'

vi.mock('../groups/groupsApi', () => ({ fetchGroups: vi.fn(), activateGroup: vi.fn(), createGroup: vi.fn(), fetchMembers: vi.fn(), fetchBans: vi.fn(() => Promise.resolve([])), fetchInvite: vi.fn() }))
vi.mock('../reminders/remindersApi', () => ({ fetchReminders: vi.fn() }))
vi.mock('../me/meApi', async (importOriginal) => ({ ...await importOriginal<object>(), markHintSeen: vi.fn() }))
vi.mock('../categories/categoriesApi', () => ({ fetchCategories: vi.fn() }))
vi.mock('../dashboard/dashboardApi', () => ({
  RECENT_OPERATIONS_LIMIT: 10,
  fetchBalance: vi.fn(),
  fetchMonthSummary: vi.fn(),
  fetchRecentOperations: vi.fn(),
}))

vi.mock('../operations/operationsApi', () => ({
  OPERATIONS_PAGE_SIZE: 20,
  NO_FILTERS: { from: null, to: null, type: null, categoryId: null },
  fetchOperations: vi.fn(),
  fetchOperation: vi.fn(),
  createOperation: vi.fn(),
  replaceOperation: vi.fn(),
  deleteOperation: vi.fn(),
  fetchRecentTags: () => Promise.resolve([]),
}))

const LANGUAGE = 'ru'
const OPERATION_ID = '6650a1b2c3d4e5f6a7b8c9d1'
const familyGroup = group({ id: FAMILY_GROUP_ID, name: 'Семья', type: 'SHARED', isActive: false, memberCount: 3 })

const visible = (elements: HTMLElement[]) => elements.filter((element) => !element.closest('[hidden]'))
const renderDashboard = () => render(<MainScreen me={me()} activeGroupId={PERSONAL_GROUP_ID} onMeChanged={vi.fn()} />)

const MONTH_NAME = new Date(2026, 9, 31).toLocaleDateString(LANGUAGE, { month: 'long' })

describe('MainScreen dashboard', () => {
  beforeAll(() => {
    Element.prototype.scrollTo = vi.fn()
  })

  afterEach(() => {
    localStorage.clear()
  })

  beforeEach(() => {
    vi.resetAllMocks()
    vi.mocked(fetchGroups).mockResolvedValue([group()])
    vi.mocked(fetchBalance).mockResolvedValue(balance())
    vi.mocked(fetchMonthSummary).mockResolvedValue(summary())
    vi.mocked(fetchRecentOperations).mockResolvedValue(operationsPage([operation()]))
    vi.mocked(activateGroup).mockResolvedValue(undefined)
    vi.mocked(fetchOperations).mockResolvedValue(operationsPage([operation()]))
    vi.mocked(fetchCategories).mockResolvedValue([])
    vi.mocked(fetchReminders).mockResolvedValue([])
    vi.mocked(fetchMembers).mockResolvedValue([])
    vi.mocked(fetchBans).mockResolvedValue([])
  })

  it('shows how much of the month income is spent and the balance', async () => {
    renderDashboard()

    const pulse = await screen.findByRole('button', { name: new RegExp(strings.homeSpent) })

    expect(within(pulse).getByText(asRendered(strings.homeOfIncome(formatMoney('300000', 'KZT', LANGUAGE), MONTH_NAME)))).toBeInTheDocument()
    expect(screen.getByText(asRendered(formatMoney('169999.5', 'KZT', LANGUAGE)))).toBeInTheDocument()
  })

  it('warns when the month expenses exceed the income', async () => {
    vi.mocked(fetchMonthSummary).mockResolvedValue(summary({ income: '10000', expense: '22400', net: '-12400' }))

    renderDashboard()

    expect(await screen.findByText(asRendered(strings.monthOverspent(formatMoney('12400', 'KZT', LANGUAGE))))).toBeInTheDocument()
  })

  it('lists recent operations with sign and day', async () => {
    renderDashboard()

    expect(visible(await screen.findAllByText(asRendered(formatSignedMoney('EXPENSE', '3500', 'KZT', LANGUAGE))))).toHaveLength(1)
    expect(visible(screen.getAllByText(new RegExp(`^${formatDayLabel('2026-10-12', new Date(), LANGUAGE)}`)))).toHaveLength(1)
  })

  it('explains empty month and empty history', async () => {
    vi.mocked(fetchMonthSummary).mockResolvedValue(summary({ income: '0', expense: '0', net: '0', operationCount: 0, expenseByCategory: [], dailyExpense: [] }))
    vi.mocked(fetchRecentOperations).mockResolvedValue(operationsPage([]))

    renderDashboard()

    expect(await screen.findByText(strings.homeForMonth(MONTH_NAME))).toBeInTheDocument()
    expect(screen.getByText(strings.recentOperationsEmpty)).toBeInTheDocument()
  })

  it('opens reports from the month line', async () => {
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: new RegExp(strings.homeSpent) }))

    expect(await screen.findByRole('button', { name: strings.reportsTitle })).toHaveAttribute('aria-current', 'page')
  })

  it('shows the group name without a picker when there is only one group', async () => {
    renderDashboard()

    expect(await screen.findByText('Личное')).toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('switches the active group and reloads its data', async () => {
    vi.mocked(fetchGroups).mockResolvedValue([group(), familyGroup])
    renderDashboard()

    await userEvent.selectOptions(await screen.findByRole('combobox'), FAMILY_GROUP_ID)

    expect(activateGroup).toHaveBeenCalledWith(FAMILY_GROUP_ID)
    await vi.waitFor(() => expect(fetchBalance).toHaveBeenLastCalledWith(FAMILY_GROUP_ID, expect.anything()))
    expect(screen.getByRole('combobox')).toHaveValue(FAMILY_GROUP_ID)
  })

  it('keeps the current group and explains when switching fails', async () => {
    vi.mocked(fetchGroups).mockResolvedValue([group(), familyGroup])
    vi.mocked(activateGroup).mockRejectedValue(new ApiRequestError('Failed to fetch', null, null))
    renderDashboard()

    await userEvent.selectOptions(await screen.findByRole('combobox'), FAMILY_GROUP_ID)

    expect(await screen.findByText(strings.groupSwitchFailed)).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toHaveValue(PERSONAL_GROUP_ID)
    expect(fetchBalance).not.toHaveBeenCalledWith(FAMILY_GROUP_ID, expect.anything())
  })

  it('explains the microphone before the first voice recording', async () => {
    renderDashboard()

    await userEvent.click((await screen.findAllByRole('button', { name: strings.recordVoice })).at(-1) as HTMLElement)

    expect(await screen.findByRole('dialog', { name: strings.voiceAskTitle })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.voiceAskLater }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('records an operation manually, refreshes the data and lets the user undo it', async () => {
    vi.mocked(fetchCategories).mockResolvedValue([category()])
    vi.mocked(createOperation).mockResolvedValue(operation({ id: 'new-op', amount: '700' }))
    vi.mocked(deleteOperation).mockResolvedValue(undefined)
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.manualEntryLabel }))
    await userEvent.type(await screen.findByRole('textbox', { name: strings.amountLabel }), '700')
    const balanceLoads = vi.mocked(fetchBalance).mock.calls.length
    await userEvent.click(screen.getByRole('button', { name: strings.record }))

    expect(await screen.findByText(strings.savedToast)).toBeInTheDocument()
    await vi.waitFor(() => expect(vi.mocked(fetchBalance).mock.calls.length).toBeGreaterThan(balanceLoads))

    await userEvent.click(screen.getByRole('button', { name: strings.undo }))

    expect(deleteOperation).toHaveBeenCalledWith(PERSONAL_GROUP_ID, 'new-op')
    expect(await screen.findByText(strings.undoneToast)).toBeInTheDocument()
  })

  it('opens the operation form when the bot reminder asks for it', async () => {
    window.history.replaceState(null, '', '/?screen=add')
    vi.mocked(fetchCategories).mockResolvedValue([category()])
    try {
      renderDashboard()

      expect(await screen.findByRole('textbox', { name: strings.amountLabel })).toBeInTheDocument()
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('opens the edit form of the operation from a card payment button', async () => {
    window.history.replaceState(null, '', `/?operation=${OPERATION_ID}`)
    vi.mocked(fetchCategories).mockResolvedValue([category()])
    vi.mocked(fetchOperation).mockResolvedValue(operation({ id: OPERATION_ID, amount: '3500' }))
    try {
      renderDashboard()

      expect(await screen.findByRole('button', { name: strings.saveChanges })).toBeInTheDocument()
      expect(fetchOperation).toHaveBeenCalledWith(PERSONAL_GROUP_ID, OPERATION_ID)
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('stays home and says so when the operation of a card payment is gone', async () => {
    window.history.replaceState(null, '', `/?operation=${OPERATION_ID}`)
    vi.mocked(fetchOperation).mockRejectedValue(new ApiRequestError('Not found', 404, null))
    try {
      renderDashboard()

      expect(await screen.findByText(strings.operationNotFoundToast)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: strings.saveChanges })).not.toBeInTheDocument()
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('welcomes a newcomer once and starts voice from the last card', async () => {
    vi.mocked(markHintSeen).mockResolvedValue(me())
    render(<MainScreen me={me({ seenHints: [] })} activeGroupId={PERSONAL_GROUP_ID} onMeChanged={vi.fn()} />)

    expect(await screen.findByRole('dialog', { name: strings.tourSummaryTitle })).toBeInTheDocument()
    while (screen.queryByRole('button', { name: strings.welcomeNext })) fireEvent.click(screen.getByRole('button', { name: strings.welcomeNext }))
    fireEvent.click(screen.getByRole('button', { name: strings.welcomeTryVoice }))

    await waitFor(() => expect(markHintSeen).toHaveBeenCalledWith('WELCOME'))
    expect(screen.queryByRole('dialog', { name: strings.tourSummaryTitle })).not.toBeInTheDocument()
  })

  it('keeps the welcome for later when the bot opens a form', async () => {
    window.history.replaceState(null, '', '/?screen=add')
    vi.mocked(fetchCategories).mockResolvedValue([category()])
    try {
      render(<MainScreen me={me({ seenHints: [] })} activeGroupId={PERSONAL_GROUP_ID} onMeChanged={vi.fn()} />)

      expect(await screen.findByRole('textbox', { name: strings.amountLabel })).toBeInTheDocument()
      expect(screen.queryByRole('dialog', { name: strings.tourSummaryTitle })).not.toBeInTheDocument()
    } finally {
      window.history.replaceState(null, '', '/')
    }
  })

  it('shows the welcome again from More', async () => {
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.tabMore }))
    await userEvent.click(await screen.findByRole('button', { name: strings.howToUse }))

    expect(await screen.findByRole('dialog', { name: strings.tourSummaryTitle })).toBeInTheDocument()
  })

  it('opens a recent operation and returns home with the back control', async () => {
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: /Продукты/ }))
    expect(screen.getByRole('heading', { name: strings.operationTitle })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: strings.back }))

    expect(screen.queryByRole('heading', { name: strings.operationTitle })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: new RegExp(`^${strings.balanceTitle}`) })).toBeVisible()
  })

  it('recovers dashboard data on retry', async () => {
    vi.mocked(fetchBalance).mockRejectedValueOnce(new ApiRequestError('Failed to fetch', null, null))
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.retry }))

    expect(await screen.findByRole('button', { name: new RegExp(`^${strings.balanceTitle}`) })).toBeInTheDocument()
  })

  it('opens the current balance from the balance on top', async () => {
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: new RegExp(`^${strings.balanceTitle}`) }))

    expect(await screen.findByRole('dialog', { name: strings.balanceNowTitle })).toBeInTheDocument()
  })

  it('opens all operations of the active group and returns home from the tab bar', async () => {
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.allOperations }))

    expect(await screen.findByRole('heading', { name: strings.operationsTitle })).toBeInTheDocument()
    expect(fetchOperations).toHaveBeenCalledWith(PERSONAL_GROUP_ID, expect.anything(), 0, expect.anything())
    expect(screen.getByRole('button', { name: strings.operationsTitle })).toHaveAttribute('aria-current', 'page')

    await userEvent.click(screen.getByRole('button', { name: strings.tabHome }))

    expect(await screen.findByRole('button', { name: new RegExp(`^${strings.balanceTitle}`) })).toBeInTheDocument()
  })

  it('opens settings from the More tab and the premium screen from there', async () => {
    vi.mocked(fetchReminders).mockResolvedValue([reminder()])
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.tabMore }))

    expect(await screen.findByRole('heading', { name: strings.moreTitle })).toBeInTheDocument()
    expect(await screen.findByText(strings.remindersOn(1))).toBeInTheDocument()
    expect(screen.getByText(strings.tierFree)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: strings.premiumButton }))

    expect(await screen.findByRole('button', { name: strings.subscribePremium })).toBeInTheDocument()
    expect(screen.getByText(strings.premiumTagline)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: strings.tabBarLabel })).not.toBeInTheDocument()
  })

  it('switches the active group to a newly created one', async () => {
    const created = group({ id: 'g-new', name: 'Квартира', type: 'SHARED', isActive: true })
    vi.mocked(createGroup).mockResolvedValue(created)
    vi.mocked(fetchMembers).mockResolvedValue([])
    vi.mocked(fetchBans).mockResolvedValue([])
    vi.mocked(fetchInvite).mockResolvedValue({ inviteToken: 'ABC', url: 'https://t.me/bot?start=join_ABC' })
    renderDashboard()

    await userEvent.click(await screen.findByRole('button', { name: strings.tabMore }))
    await userEvent.click(await screen.findByRole('button', { name: new RegExp(strings.groupsTitle) }))
    await userEvent.click(await screen.findByRole('button', { name: strings.createGroup }))
    await userEvent.type(screen.getByRole('textbox', { name: strings.nameLabel }), 'Квартира')
    await userEvent.click(screen.getByRole('button', { name: strings.createGroup }))

    expect(await screen.findByText(strings.groupReadyTitle('Квартира'))).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.later }))
    await userEvent.click(screen.getByRole('button', { name: strings.back }))
    await userEvent.click(screen.getByRole('button', { name: strings.back }))
    await userEvent.click(screen.getByRole('button', { name: strings.tabHome }))

    await vi.waitFor(() => expect(fetchBalance).toHaveBeenCalledWith('g-new', expect.anything()))
  })
})

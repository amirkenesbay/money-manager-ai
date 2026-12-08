import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Plugin } from 'vite'
import { AUTH_SCHEME } from '../src/api/auth.ts'
import type { Account, AccountsOverview, Transfer, AnswerCard, AskSuggestions, Debts, ImportPreview, ImportResult, Loan, Settlement, AppHint, AppTheme, Budget, CategoryRule, DigestKind, GroupNoticeLevel, RecurringList, RecurringPayment, VoiceResult, AnalyticsReport, ApiErrorBody, ApiErrorCode, Balance, Category, CategoryReport, ComparisonReport, Currency, Group, Invite, Me, Member, MembersReport, MonthSummary, Operation, OperationsPage, Reminder, ReminderInput, SubscriptionTier } from '../src/api/types.ts'

const API_PREFIX = '/api/v1'
const SCENARIO_PARAM = 'mock'
const DEFAULT_SCENARIO = 'ok'
const EMPTY_SCENARIO = 'empty'
const NOGROUP_SCENARIO = 'nogroup'
const INVITED_SCENARIO = 'invited'
const RESPONSE_DELAY_MS = 600
const SLOW_RESPONSE_DELAY_MS = 4000
const FLAKY_FAILURES_BEFORE_SUCCESS = 2
export const PERSONAL_GROUP_ID = '6650a1b2c3d4e5f6a7b8c9d0'
const LAUNCH_OPERATION_ID = '6650a1b2c3d4e5f6a7b8c9d1'
const FAMILY_GROUP_ID = '6650a1b2c3d4e5f6a7b8c9d1'
const PREMIUM_EXPIRES_AT = '2026-12-31T00:00:00Z'
const NO_CONTENT_STATUS = 204
const QUESTION_SCENARIO = 'question'
const CATEGORY_ORDER = 'order'
const NUMBER_IN_TEXT = /\d/
const UNKNOWN_QUESTION = /погод|weather|ауа райы/i
const GROUP_ROUTE = /^\/groups\/([0-9a-f]{24})(?:\/(balance|summary|operations|activate|categories|category-rules|notices|tags|recurring|export|budgets|members|bans|leave|invite|accounts|initial-balance|voice|ask|debts|loans|imports|reports\/[a-z]+))?(?:\/([^/]+))?(?:\/(limit|repayments|columns|account|reconcile))?(?:\/([^/]+))?$/
const REMINDER_ROUTE = /^\/notifications(?:\/([^/]+))?$/
const GROUP_ID_PREFIX = '6650a1b2c3d4e5f6a7b8'
const GROUP_ID_DIGITS = 4
const BOT_LINK = 'https://t.me/moneyManagerAIbot?start=join_'
const CONFLICT_STATUS = 409
const CREATED_STATUS = 201
const DEFAULT_REMINDER_ICON = '🔔'
const VOICE_DELAY_MS = 1500
const AI_REQUESTS_PER_DAY_PAID = 20
const SUBSCRIBE_URL = 'https://t.me/tribute/app?startapp=s11rb'
const DEFAULT_PAGE_SIZE = 20
const FILLER_OPERATIONS = 26

type Body = AccountsOverview | Transfer | { count: number } | { amount: string } | { token: string } | { enabled: boolean } | string[] | AnswerCard | AskSuggestions | Debts | Settlement | Loan | ImportPreview | ImportResult | RecurringList | RecurringPayment | Budget[] | CategoryRule[] | Me | Group | Group[] | Balance | MonthSummary | Operation | OperationsPage | Category | Category[] | AnalyticsReport | ComparisonReport | MembersReport | CategoryReport | Member[] | Invite | Reminder | Reminder[] | VoiceResult | ApiErrorBody | null
export type MockResponse = { status: number; body: Body; delayMs?: number }

const ok = (body: Body, delayMs?: number): MockResponse => ({ status: 200, body, delayMs })


const profile = { language: 'ru', languageSelected: true, onboardingCompleted: true, timezone: null as string | null, timezoneAuto: true, theme: 'SYSTEM' as AppTheme, seenHints: [] as AppHint[], mutedDigests: [] as DigestKind[], recurringHeadsUp: true }

const me = (activeGroupId: string | null, tier: SubscriptionTier): Me => ({
  userId: 1,
  firstName: 'Dev',
  username: 'dev',
  language: profile.language,
  languageSelected: profile.languageSelected,
  onboardingCompleted: profile.onboardingCompleted,
  timezone: profile.timezone,
  timezoneAuto: profile.timezoneAuto,
  theme: profile.theme,
  activeGroupId,
  seenHints: profile.seenHints,
  mutedDigests: profile.mutedDigests,
  recurringHeadsUp: profile.recurringHeadsUp,
  subscription: {
    tier,
    expiresAt: tier === 'PAID' ? PREMIUM_EXPIRES_AT : null,
    subscribeUrl: SUBSCRIBE_URL,
    aiRequestsPerDayPaid: AI_REQUESTS_PER_DAY_PAID,
  },
})

const failure = (status: number, code: ApiErrorCode, message: string, details: Record<string, unknown> = {}): MockResponse =>
  ({ status, body: { code, message, details } })

const serverError: MockResponse = {
  status: 500,
  body: { code: 'INTERNAL_ERROR', message: 'Что-то пошло не так. Попробуйте ещё раз чуть позже.', details: {} },
}

const unauthorized: MockResponse = {
  status: 401,
  body: { code: 'UNAUTHORIZED', message: 'Не удалось подтвердить вход через Telegram. Откройте приложение заново из бота.', details: {} },
}

let groups: Group[] = [
  { id: PERSONAL_GROUP_ID, name: 'Личное', type: 'PERSONAL', currency: 'KZT', isOwner: true, isActive: true, memberCount: 1, initialBalance: '2000000', monthStartDay: 1, noticeLevel: 'ALL', splitExpenses: false, splitDefault: 'MINE' },
  { id: FAMILY_GROUP_ID, name: 'Семья', type: 'SHARED', currency: 'USD', isOwner: false, isActive: false, memberCount: 3, initialBalance: '0', monthStartDay: 1, noticeLevel: 'ALL', splitExpenses: true, splitDefault: 'MINE' },
]

const groupOf = (groupId: string): Group => groups.find((group) => group.id === groupId) ?? groups[0]

const currencyOf = (groupId: string): Currency => groupOf(groupId).currency

const currentMonth = (): string => new Date().toISOString().slice(0, 7)

const isoDay = (date: Date): string => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const periodOf = (groupId: string, month: string): { from: string; to: string } => {
  const [year, monthNumber] = month.split('-').map(Number)
  const startDay = groupOf(groupId).monthStartDay
  return { from: isoDay(new Date(year, monthNumber - 1, startDay)), to: isoDay(new Date(year, monthNumber, startDay - 1)) }
}

const daysAgo = (days: number): string => new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)

const operation = (id: string, type: Operation['type'], amount: string, icon: string, name: string, days: number, description: string | null): Operation =>
  ({ id, type, amount, categoryId: name, categoryName: name, categoryIcon: icon, operationDate: daysAgo(days), description, creatorId: 1, creatorName: 'Dev' })

const operations: Record<string, Operation[]> = {
  [PERSONAL_GROUP_ID]: [
    { ...operation(LAUNCH_OPERATION_ID, 'EXPENSE', '3500', '🛒', 'Продукты', 0, 'Магнум #отпуск'), accountId: 'acc-gold' },
    { ...operation('p2', 'EXPENSE', '1200', '🚕', 'Такси', 1, null), accountId: 'acc-halyk' },
    { ...operation('p3', 'INCOME', '450000', '💰', 'Зарплата', 3, null), accountId: 'acc-gold' },
    operation('p4', 'EXPENSE', '18750.5', '🎬', 'Развлечения', 4, 'Концерт с очень длинным описанием, которое не должно ломать вёрстку'),
    { ...operation('p5', 'EXPENSE', '8000', '🛒', 'Продукты', 6, null), accountId: 'acc-cash' },
    ...Array.from({ length: FILLER_OPERATIONS }, (_, index) =>
      operation(`p-old-${index}`, 'EXPENSE', String(500 + index * 100), '☕', 'Кофе', 7 + index, null)),
  ],
  [FAMILY_GROUP_ID]: [
    { ...operation('f1', 'EXPENSE', '2500', '🏠', 'Аренда', 2, null), payerId: 7, participantIds: [1, 7, 8] },
    operation('f2', 'INCOME', '3200', '💰', 'Зарплата', 5, null),
    { ...operation('f3', 'EXPENSE', '90', '🍔', 'Кафе', 1, 'Ужин'), payerId: 1, participantIds: [1, 7, 8], accountId: 'acc-f-halyk' },
    { ...operation('f4', 'EXPENSE', '30', '🚕', 'Такси', 0, null), payerId: 8, participantIds: [1, 8], creatorId: 8, creatorName: 'Данияр', accountId: 'acc-f-halyk' },
  ],
}

const balanceOf = (groupId: string): Balance => {
  const sum = (type: Operation['type']) => operations[groupId].filter((op) => op.type === type).reduce((total, op) => total + Number(op.amount), 0)
  const initial = Number(groupOf(groupId).initialBalance)
  return { currency: currencyOf(groupId), initial: String(initial), income: String(sum('INCOME')), expense: String(sum('EXPENSE')), total: String(initial + sum('INCOME') - sum('EXPENSE')) }
}

const summaryOf = (groupId: string, accountIds: string[] = []): MonthSummary => {
  const groupOperations = operations[groupId].filter((op) => inAccounts(op, accountIds))
  const sum = (type: Operation['type']) => groupOperations.filter((op) => op.type === type).reduce((total, op) => total + Number(op.amount), 0)
  const totals = new Map<string, { icon: string; total: number }>()
  groupOperations.filter((op) => op.type === 'EXPENSE').forEach((op) => {
    const current = totals.get(op.categoryName) ?? { icon: op.categoryIcon, total: 0 }
    totals.set(op.categoryName, { icon: current.icon, total: current.total + Number(op.amount) })
  })
  return {
    month: currentMonth(),
    ...periodOf(groupId, currentMonth()),
    currency: currencyOf(groupId),
    income: String(sum('INCOME')),
    expense: String(sum('EXPENSE')),
    net: String(sum('INCOME') - sum('EXPENSE')),
    operationCount: groupOperations.length,
    expenseByCategory: [...totals.entries()]
      .sort(([, a], [, b]) => b.total - a.total)
      .map(([name, { icon, total }]) => ({ icon, name, total: String(total) })),
    dailyExpense: dailyExpenseOf(groupOperations),
  }
}

const dailyExpenseOf = (groupOperations: Operation[]): MonthSummary['dailyExpense'] => {
  const totals = new Map<string, number>()
  groupOperations.filter((op) => op.type === 'EXPENSE').forEach((op) => totals.set(op.operationDate, (totals.get(op.operationDate) ?? 0) + Number(op.amount)))
  return [...totals].sort(([a], [b]) => a.localeCompare(b)).map(([date, total]) => ({ date, total: String(total) }))
}

const emptySummary = (groupId: string): MonthSummary =>
  ({ ...summaryOf(groupId), income: '0', expense: '0', net: '0', operationCount: 0, expenseByCategory: [], dailyExpense: [] })

let activeGroupId = PERSONAL_GROUP_ID
const setupDone = new Set<string>()
let flakyCalls = 0

const meScenarios: Record<string, () => MockResponse> = {
  ok: () => ok(me(activeGroupId, 'FREE')),
  [EMPTY_SCENARIO]: () => ok(me(activeGroupId, 'FREE')),
  premium: () => ok(me(activeGroupId, 'PAID')),
  [NOGROUP_SCENARIO]: () => ok(setupDone.has(NOGROUP_SCENARIO) ? me(activeGroupId, 'FREE') : { ...me(null, 'FREE'), languageSelected: false, onboardingCompleted: false }),
  [INVITED_SCENARIO]: () => ok({ ...me(FAMILY_GROUP_ID, 'FREE'), languageSelected: setupDone.has(INVITED_SCENARIO) }),
  error: () => serverError,
  slow: () => ok(me(activeGroupId, 'FREE'), SLOW_RESPONSE_DELAY_MS),
  flaky: () => (flakyCalls++ % (FLAKY_FAILURES_BEFORE_SUCCESS + 1) < FLAKY_FAILURES_BEFORE_SUCCESS
    ? serverError
    : ok(me(activeGroupId, 'FREE'))),
}

const categories: Record<string, Category[]> = {}
const DEMO_LIMITS: Record<string, string> = { Продукты: '3000', Такси: '1400', Кафе: '50000' }
const HUNDRED = 100
let createdCategories = 0

function categoriesOf(groupId: string): Category[] {
  if (!categories[groupId]) {
    const seen = new Map<string, Category>()
    operations[groupId].forEach((op) => seen.set(op.categoryName, { id: op.categoryId, name: op.categoryName, icon: op.categoryIcon, type: op.type, monthlyLimit: DEMO_LIMITS[op.categoryName] ?? null, rollover: op.categoryName === 'Продукты' }))
    categories[groupId] = [...seen.values()]
  }
  return categories[groupId]
}

const DEMO_CARRIED_OVER = 1500

function budgetsOf(groupId: string): Budget[] {
  const spentOf = (categoryId: string) => monthOperations(groupId, currentMonth())
    .filter((op) => op.type === 'EXPENSE' && op.categoryId === categoryId)
    .reduce((total, op) => total + Number(op.amount), 0)
  return categoriesOf(groupId)
    .filter((category) => category.monthlyLimit !== null)
    .map((category) => {
      const limit = Number(category.monthlyLimit)
      const carriedOver = category.rollover ? DEMO_CARRIED_OVER : 0
      const spent = spentOf(category.id)
      return {
        categoryId: category.id, icon: category.icon, name: category.name, limit: String(limit), carriedOver: String(carriedOver), spent: String(spent),
        remaining: String(limit + carriedOver - spent), percent: Math.floor((spent * HUNDRED) / (limit + carriedOver)), ...periodOf(groupId, currentMonth()),
      }
    })
    .sort((a, b) => b.percent - a.percent)
}

function setLimit(groupId: string, categoryId: string, body: string): MockResponse {
  const list = categoriesOf(groupId)
  const { amount, rollover } = JSON.parse(body) as { amount: string | null; rollover: boolean }
  categories[groupId] = list.map((category) => (category.id === categoryId ? { ...category, monthlyLimit: amount, rollover: amount !== null && rollover } : category))
  return ok(categories[groupId].find((category) => category.id === categoryId) ?? null)
}

function mutateCategory(groupId: string, method: string, categoryId: string | undefined, body: string): MockResponse {
  const list = categoriesOf(groupId)
  if (categoryId === CATEGORY_ORDER) {
    const ids = (JSON.parse(body) as { ids: string[] }).ids
    categories[groupId] = [...list].sort((left, right) => ids.indexOf(left.id) - ids.indexOf(right.id))
    return ok(categories[groupId])
  }
  if (method === 'DELETE') {
    categories[groupId] = list.filter((category) => category.id !== categoryId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const input = JSON.parse(body) as Partial<Category>
  const current = list.find((category) => category.id === categoryId)
  const type = current?.type ?? input.type ?? 'EXPENSE'
  const name = input.name?.trim() ?? current?.name ?? ''
  if (list.some((category) => category.name === name && category.type === type && category.id !== categoryId)) {
    return failure(CONFLICT_STATUS, 'CATEGORY_DUPLICATE', `Категория «${name}» уже есть.`)
  }
  if (!current) {
    createdCategories += 1
    const created: Category = { id: `cat-new-${createdCategories}`, name, icon: input.icon ?? '📌', type, monthlyLimit: null, rollover: false }
    categories[groupId] = [...list, created]
    return { status: CREATED_STATUS, body: created }
  }
  const updated: Category = { ...current, name, icon: input.icon ?? current.icon }
  categories[groupId] = list.map((category) => (category.id === categoryId ? updated : category))
  return ok(updated)
}

function operationsResponse(groupId: string, query: URLSearchParams): MockResponse {
  const from = query.get('from')
  const to = query.get('to')
  const page = Number(query.get('page') ?? 0)
  const size = Number(query.get('size') ?? DEFAULT_PAGE_SIZE)
  const matching = operations[groupId].filter((op) =>
    (from === null || op.operationDate >= from) &&
    (to === null || op.operationDate <= to) &&
    (query.get('type') === null || op.type === query.get('type')) &&
    (query.get('categoryId') === null || op.categoryId === query.get('categoryId')) &&
    (query.get('creatorId') === null || String(op.creatorId) === query.get('creatorId')) &&
    matchesSearch(op, query.get('q')) &&
    inAccounts(op, query.getAll('accountIds')))
  const narrowed = query.get('q') !== null || query.get('creatorId') !== null
  const totals = narrowed ? { income: String(sumOf(matching, 'INCOME')), expense: String(sumOf(matching, 'EXPENSE')), count: matching.length } : null
  return ok({ items: matching.slice(page * size, (page + 1) * size), page, size, totalItems: matching.length, totals })
}

const matchesSearch = (op: Operation, search: string | null): boolean => {
  if (search === null) return true
  const needle = search.toLowerCase()
  return [op.description ?? '', op.categoryName, op.amount].some((field) => field.toLowerCase().includes(needle))
}

const monthOperations = (groupId: string, month: string) => operations[groupId].filter((op) => op.operationDate.startsWith(month))

const sumOf = (ops: Operation[], type: Operation['type']) => ops.filter((op) => op.type === type).reduce((total, op) => total + Number(op.amount), 0)

const shiftMonth = (month: string, delta: number): string => {
  const [year, monthNumber] = month.split('-').map(Number)
  const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
  return date.toISOString().slice(0, 7)
}

function analyticsReport(groupId: string, month: string): AnalyticsReport {
  const ops = monthOperations(groupId, month)
  const expenses = ops.filter((op) => op.type === 'EXPENSE')
  const totals = new Map<string, { icon: string; total: number }>()
  expenses.forEach((op) => totals.set(op.categoryName, { icon: op.categoryIcon, total: (totals.get(op.categoryName)?.total ?? 0) + Number(op.amount) }))
  const max = [...expenses].sort((a, b) => Number(b.amount) - Number(a.amount))[0]
  return {
    month,
    ...periodOf(groupId, month),
    currency: currencyOf(groupId),
    income: String(sumOf(ops, 'INCOME')),
    expense: String(sumOf(ops, 'EXPENSE')),
    operationCount: ops.length,
    daysInMonth: 31,
    topExpenses: [...totals.entries()].sort(([, a], [, b]) => b.total - a.total).slice(0, 3).map(([name, { icon, total }]) => ({ icon, name, total: String(total) })),
    maxExpense: max ? { amount: max.amount, icon: max.categoryIcon, categoryName: max.categoryName, date: max.operationDate } : null,
    mostExpensiveDay: max ? { date: max.operationDate, total: max.amount } : null,
  }
}

function comparisonReport(groupId: string, month: string): ComparisonReport {
  const previous = monthOperations(groupId, shiftMonth(month, -1))
  const current = monthOperations(groupId, month)
  return {
    month,
    ...periodOf(groupId, month),
    previousMonth: shiftMonth(month, -1),
    currency: currencyOf(groupId),
    income: { previous: String(sumOf(previous, 'INCOME')), current: String(sumOf(current, 'INCOME')) },
    expense: { previous: String(sumOf(previous, 'EXPENSE')), current: String(sumOf(current, 'EXPENSE')) },
    categories: [],
  }
}

function membersReport(groupId: string, month: string): MembersReport {
  const ops = monthOperations(groupId, month)
  const expense = sumOf(ops, 'EXPENSE')
  const shared = groups.find((group) => group.id === groupId)?.type === 'SHARED'
  const expenseByMember = expense === 0 ? [] : shared
    ? [{ name: 'Dev', total: String(Math.round(expense * 0.6)) }, { name: 'Айгерим', total: String(Math.round(expense * 0.4)) }]
    : [{ name: 'Dev', total: String(expense) }]
  return { month, ...periodOf(groupId, month), currency: currencyOf(groupId), income: String(sumOf(ops, 'INCOME')), expense: String(expense), incomeByMember: [], expenseByMember }
}

function categoryReport(groupId: string, categoryId: string): CategoryReport {
  const category = categoriesOf(groupId).find((candidate) => candidate.id === categoryId) ?? categoriesOf(groupId)[0]
  const thisMonth = currentMonth()
  return {
    categoryId: category.id,
    icon: category.icon,
    name: category.name,
    currency: currencyOf(groupId),
    months: [5, 4, 3, 2, 1, 0].map((back) => {
      const month = shiftMonth(thisMonth, -back)
      const ops = operations[groupId].filter((op) => op.categoryId === category.id && op.operationDate.startsWith(month))
      const total = back === 0 ? ops.reduce((sum, op) => sum + Number(op.amount), 0) : 15000 + back * 2500
      return { month, total: String(total), count: ops.length || back + 2 }
    }),
  }
}

function reportRoute(groupId: string, report: string, query: URLSearchParams): MockResponse {
  const month = query.get('month') ?? currentMonth()
  switch (report) {
    case 'analytics':
      return ok(analyticsReport(groupId, month))
    case 'comparison':
      return ok(comparisonReport(groupId, month))
    case 'members':
      return ok(membersReport(groupId, month))
    default:
      return ok(categoryReport(groupId, query.get('categoryId') ?? ''))
  }
}

interface OperationInput {
  type: Operation['type']
  amount: string
  categoryId: string
  operationDate: string
  description: string | null
  payerId?: number | null
  participantIds?: number[] | null
}

const OPERATION_NOT_FOUND_MESSAGE = 'Операция не найдена. Возможно, её уже удалили.'

let createdOperations = 0

function toOperation(groupId: string, id: string, input: OperationInput): Operation {
  const category = categoriesOf(groupId).find((candidate) => candidate.id === input.categoryId)
  const group = groupOf(groupId)
  const split = group.splitExpenses && input.type === 'EXPENSE' && input.payerId == null
    ? { payerId: 1, participantIds: group.splitDefault === 'EVERYONE' ? MEMBERS.map((member) => member.userId) : [1] }
    : {}
  return { id, ...input, ...split, categoryName: category?.name ?? input.categoryId, categoryIcon: category?.icon ?? '📌', creatorId: 1, creatorName: 'Dev' }
}

function mutateOperation(groupId: string, method: string, operationId: string | undefined, body: string): MockResponse {
  const groupOperations = operations[groupId]
  if (method === 'POST') {
    createdOperations += 1
    const created = toOperation(groupId, `new-${createdOperations}`, JSON.parse(body) as OperationInput)
    operations[groupId] = [created, ...groupOperations].sort((a, b) => b.operationDate.localeCompare(a.operationDate))
    return { status: 201, body: created }
  }
  const index = groupOperations.findIndex((op) => op.id === operationId)
  if (index < 0) return { status: 404, body: { code: 'NOT_FOUND', message: OPERATION_NOT_FOUND_MESSAGE, details: {} } }
  if (method === 'DELETE') {
    operations[groupId] = groupOperations.filter((op) => op.id !== operationId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const replaced = toOperation(groupId, groupOperations[index].id, JSON.parse(body) as OperationInput)
  operations[groupId] = groupOperations.map((op) => (op.id === operationId ? replaced : op))
  return ok(replaced)
}

function findOperation(groupId: string, operationId: string): MockResponse {
  const found = operations[groupId].find((op) => op.id === operationId)
  return found ? ok(found) : { status: 404, body: { code: 'NOT_FOUND', message: OPERATION_NOT_FOUND_MESSAGE, details: {} } }
}

const inAccounts = (op: Operation, accountIds: string[]): boolean => accountIds.length === 0 || accountIds.includes(op.accountId ?? '')

const PREVIOUS_MONTH_SPENT = '64000'

type StoredAccount = Omit<Account, 'balance'>
type AccountInputBody = Omit<StoredAccount, 'id' | 'monthlyLimit' | 'monthSpent' | 'previousMonthSpent'>

const account = (id: string, name: string, bank: string, kind: Account['kind'], color: Account['color'], initialBalance: string, creditLimit: string | null = null, ownerId: number | null = null, monthlyLimit: string | null = null, monthSpent = '0'): StoredAccount =>
  ({ id, name, bank, kind, color, ownerId, initialBalance, creditLimit, monthlyLimit, monthSpent, previousMonthSpent: monthlyLimit ? PREVIOUS_MONTH_SPENT : '0' })

const accounts: Record<string, StoredAccount[]> = {
  [PERSONAL_GROUP_ID]: [
    account('acc-gold', 'Kaspi Gold', 'Kaspi', 'CARD', 'RED', '41000', null, null, '100000', '82000'),
    account('acc-cushion', 'Подушка', 'Kaspi', 'DEPOSIT', 'VIOLET', '1200000', null, null, '50000', '20000'),
    account('acc-trip', 'Отпуск', 'Kaspi', 'DEPOSIT', 'TEAL', '300000'),
    account('acc-red', 'Kaspi Red', 'Kaspi', 'CREDIT', 'RED', '-45000', '300000'),
    account('acc-halyk', 'Halyk Карта', 'Halyk', 'CARD', 'GREEN', '150000'),
    account('acc-cash', 'Кошелёк', 'Наличные', 'CARD', 'ORANGE', '61000'),
  ],
  [FAMILY_GROUP_ID]: [
    account('acc-f-gold', 'Kaspi Gold', 'Kaspi', 'CARD', 'RED', '900', null, 1),
    account('acc-f-halyk', 'Halyk Карта', 'Halyk', 'CARD', 'GREEN', '2600', null, 8),
    account('acc-f-repair', 'На ремонт', 'Halyk', 'DEPOSIT', 'ORANGE', '400', null, 8),
    account('acc-f-wallet', 'Кошелёк', 'Наличные', 'CARD', 'ORANGE', '500'),
  ],
}
const transfers: Record<string, Transfer[]> = {}
let createdAccounts = 0

const accountBalance = (groupId: string, stored: StoredAccount): string => {
  const ops = operations[groupId].filter((op) => op.accountId === stored.id)
  const moved = (transfers[groupId] ?? []).reduce((sum, transfer) =>
    sum + (transfer.toAccountId === stored.id ? Number(transfer.amount) : 0) - (transfer.fromAccountId === stored.id ? Number(transfer.amount) : 0), 0)
  return String(Number(stored.initialBalance) + sumOf(ops, 'INCOME') - sumOf(ops, 'EXPENSE') + moved)
}

function accountsOverview(groupId: string): AccountsOverview {
  const list = (accounts[groupId] ?? []).map((stored) => ({ ...stored, balance: accountBalance(groupId, stored) }))
  const total = Number(balanceOf(groupId).total)
  const assigned = list.reduce((sum, item) => sum + Number(item.balance), 0)
  const lastUsed = operations[groupId].find((op) => op.accountId)?.accountId ?? null
  return { accounts: list, total: String(total), unassigned: String(total - assigned), lastUsedAccountId: lastUsed }
}

function banksRoute(groupId: string, method: string, body: string, query: URLSearchParams): MockResponse {
  const list = accounts[groupId] ?? []
  if (method === 'PATCH') {
    const { name, newName } = JSON.parse(body) as { name: string; newName: string }
    accounts[groupId] = list.map((stored) => (stored.bank === name ? { ...stored, bank: newName } : stored))
    return ok(accountsOverview(groupId))
  }
  const removed = new Set(list.filter((stored) => stored.bank === query.get('name')).map((stored) => stored.id))
  accounts[groupId] = list.filter((stored) => !removed.has(stored.id))
  operations[groupId] = operations[groupId].map((op) => (op.accountId && removed.has(op.accountId) ? { ...op, accountId: null } : op))
  return { status: NO_CONTENT_STATUS, body: null }
}

function accountsRoute(groupId: string, method: string, itemId: string | undefined, action: string | undefined, body: string, query: URLSearchParams): MockResponse {
  const list = accounts[groupId] ?? []
  if (itemId === 'banks') return banksRoute(groupId, method, body, query)
  if (itemId === 'transfers' && method === 'POST') {
    const input = JSON.parse(body) as Omit<Transfer, 'id' | 'creatorId'>
    const created: Transfer = { ...input, id: `tr-${(transfers[groupId] ?? []).length + 1}`, creatorId: 1 }
    transfers[groupId] = [...(transfers[groupId] ?? []), created]
    return { status: CREATED_STATUS, body: created }
  }
  if (method === 'DELETE') {
    accounts[groupId] = list.filter((stored) => stored.id !== itemId)
    operations[groupId] = operations[groupId].map((op) => (op.accountId === itemId ? { ...op, accountId: null } : op))
    return { status: NO_CONTENT_STATUS, body: null }
  }
  if (method === 'POST') {
    createdAccounts += 1
    accounts[groupId] = [...list, { ...(JSON.parse(body) as AccountInputBody), id: `acc-new-${createdAccounts}`, monthlyLimit: null, monthSpent: '0', previousMonthSpent: '0' }]
    return { status: CREATED_STATUS, body: accountsOverview(groupId) }
  }
  if (method === 'PUT' && itemId === 'order') {
    const order = (JSON.parse(body) as { accountIds: string[] }).accountIds
    accounts[groupId] = [...list].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    return ok(accountsOverview(groupId))
  }
  if (method === 'PUT' && itemId && action === 'limit') {
    const { limit } = JSON.parse(body) as { limit: number | null }
    accounts[groupId] = list.map((stored) => (stored.id === itemId ? { ...stored, monthlyLimit: limit === null ? null : String(limit) } : stored))
  } else if (method === 'PUT' && itemId) {
    accounts[groupId] = list.map((stored) => (stored.id === itemId ? { ...stored, ...(JSON.parse(body) as AccountInputBody) } : stored))
  }
  return ok(accountsOverview(groupId))
}

function reconcileRoute(groupId: string, accountId: string | undefined, body: string): MockResponse {
  const stored = (accounts[groupId] ?? []).find((candidate) => candidate.id === accountId)
  if (!stored) return { status: 404, body: { code: 'NOT_FOUND', message: 'Счёт не найден.', details: {} } }
  const difference = Number((JSON.parse(body) as { actualBalance: string }).actualBalance) - Number(accountBalance(groupId, stored))
  if (difference !== 0) {
    createdOperations += 1
    const type = difference < 0 ? 'EXPENSE' : 'INCOME'
    const created = { ...operation(`new-${createdOperations}`, type, String(Math.abs(difference)), '❔', 'Неучтённое', 0, null), accountId: stored.id }
    operations[groupId] = [created, ...operations[groupId]]
  }
  return ok(accountsOverview(groupId))
}

function moveOperation(groupId: string, operationId: string | undefined, body: string): MockResponse {
  const { accountId } = JSON.parse(body) as { accountId: string | null }
  operations[groupId] = operations[groupId].map((op) => (op.id === operationId ? { ...op, accountId } : op))
  return ok(operations[groupId].find((op) => op.id === operationId) ?? null)
}

const MEMBERS: Member[] = [
  { userId: 7, name: 'Айгерим', isOwner: true },
  { userId: 1, name: 'Dev', isOwner: false },
  { userId: 8, name: 'Данияр', isOwner: false },
]

const removedMembers = new Map<string, Set<number>>()
const bannedMembers = new Map<string, Set<number>>()

const idsIn = (store: Map<string, Set<number>>, groupId: string): Set<number> => {
  if (!store.has(groupId)) store.set(groupId, new Set())
  return store.get(groupId) as Set<number>
}

function membersOf(groupId: string): Member[] {
  const members = groupOf(groupId).isOwner ? MEMBERS.map((member) => ({ ...member, isOwner: member.userId === 1 })) : MEMBERS
  return members.filter((member) => !idsIn(removedMembers, groupId).has(member.userId))
}

function membershipRoute(groupId: string, resource: string, method: string, itemId: string | undefined, query: URLSearchParams): MockResponse {
  const userId = Number(itemId)
  if (resource === 'leave') return mutateGroup(groupId, 'DELETE', '')
  if (resource === 'bans' && method === 'DELETE') idsIn(bannedMembers, groupId).delete(userId)
  if (resource === 'members' && method === 'DELETE') {
    idsIn(removedMembers, groupId).add(userId)
    if (query.get('ban') === 'true') idsIn(bannedMembers, groupId).add(userId)
  }
  if (method === 'DELETE') return { status: NO_CONTENT_STATUS, body: null }
  return ok(MEMBERS.filter((member) => idsIn(bannedMembers, groupId).has(member.userId)).map((member) => ({ ...member, isOwner: false })))
}

let createdGroups = 0

let debts: Omit<Debts, 'owedToMe' | 'iOwe' | 'loans'> = {
  balance: '15',
  mine: [
    { userId: 7, name: 'Айгерим', amount: '30', items: [
      { kind: 'EXPENSE', amount: '30', date: daysAgo(1), operationId: 'f3', icon: '🍔', title: 'Ужин' },
    ] },
    { userId: 8, name: 'Данияр', amount: '-15', items: [
      { kind: 'EXPENSE', amount: '-15', date: daysAgo(0), operationId: 'f4', icon: '🚕', title: 'Такси' },
    ] },
  ],
  others: [{ fromId: 8, fromName: 'Данияр', toId: 7, toName: 'Айгерим', amount: '20' }],
  history: [],
}
const remindedDebtors = new Set<number>()

const loanOf = (loan: Omit<Loan, 'repaid' | 'remaining' | 'open'>): Loan => {
  const repaid = loan.repayments.reduce((total, repayment) => total + Number(repayment.amount), 0)
  const remaining = Math.max(0, Number(loan.amount) - repaid)
  return { ...loan, repaid: String(repaid), remaining: String(remaining), open: remaining > 0 }
}

const loans: Record<string, Loan[]> = {
  [PERSONAL_GROUP_ID]: [
    loanOf({ id: 'loan-1', direction: 'LENT', person: 'Ерлан', amount: '20000', lentOn: daysAgo(5), dueDate: daysAgo(-25), note: 'на ремонт', repayments: [{ id: 'rep-1', amount: '5000', date: daysAgo(2) }] }),
    loanOf({ id: 'loan-2', direction: 'LENT', person: 'Берик', amount: '8000', lentOn: daysAgo(20), dueDate: daysAgo(3), note: null, repayments: [] }),
    loanOf({ id: 'loan-3', direction: 'BORROWED', person: 'Мама', amount: '50000', lentOn: daysAgo(30), dueDate: null, note: null, repayments: [] }),
  ],
  [FAMILY_GROUP_ID]: [],
}

const remainingOf = (groupId: string, direction: Loan['direction']) =>
  (loans[groupId] ?? []).filter((loan) => loan.open && loan.direction === direction).reduce((total, loan) => total + Number(loan.remaining), 0)

function debtsOf(groupId: string): Debts {
  const group = groupId === FAMILY_GROUP_ID ? debts : { ...debts, mine: [], others: [], history: [] }
  const owedToMe = group.mine.filter((debt) => Number(debt.amount) > 0).reduce((total, debt) => total + Number(debt.amount), 0) + remainingOf(groupId, 'LENT')
  const iOwe = group.mine.filter((debt) => Number(debt.amount) < 0).reduce((total, debt) => total - Number(debt.amount), 0) + remainingOf(groupId, 'BORROWED')
  return { ...group, owedToMe: String(owedToMe), iOwe: String(iOwe), balance: String(owedToMe - iOwe), loans: loans[groupId] ?? [] }
}

function loansRoute(groupId: string, method: string, loanId: string | undefined, action: string | undefined, subId: string | undefined, body: string): MockResponse {
  const list = loans[groupId] ?? []
  if (loanId === 'people') return ok([...new Set(list.map((loan) => loan.person))])
  if (method === 'POST' && !loanId) {
    const input = JSON.parse(body) as { direction: Loan['direction']; person: string; amount: string; dueDate: string | null; note: string | null }
    const created = loanOf({ ...input, id: `loan-${Date.now()}`, lentOn: daysAgo(0), repayments: [] })
    loans[groupId] = [created, ...list]
    return { status: 201, body: created }
  }
  const index = list.findIndex((loan) => loan.id === loanId)
  if (index < 0) return failure(404, 'NOT_FOUND', 'Долг не найден.')
  if (method === 'DELETE' && !action) {
    loans[groupId] = list.filter((loan) => loan.id !== loanId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const current = list[index]
  const repayments = method === 'DELETE'
    ? current.repayments.filter((repayment) => repayment.id !== subId)
    : [{ id: `rep-${Date.now()}`, amount: (JSON.parse(body) as { amount: string | null }).amount ?? current.remaining, date: daysAgo(0) }, ...current.repayments]
  const updated = loanOf({ ...current, repayments })
  loans[groupId] = list.map((loan) => (loan.id === loanId ? updated : loan))
  return { status: method === 'DELETE' ? 200 : 201, body: updated }
}

const IMPORT_TOKEN = 'import-token'
const UNKNOWN_FILE_MARK = 'unknown'
let importsCommitted = 0
function importPreview(needsColumns: boolean): ImportPreview {
  const columns: ImportPreview['columns'] = [
    { header: needsColumns ? 'when' : 'date', samples: [daysAgo(1), daysAgo(2)], role: needsColumns ? null : 'DATE' },
    { header: needsColumns ? 'sum' : 'outcome', samples: ['1500', '3500'], role: needsColumns ? null : 'EXPENSE' },
    { header: needsColumns ? 'group' : 'categoryName', samples: ['Кофейни', 'Продукты'], role: needsColumns ? null : 'CATEGORY' },
  ]
  if (needsColumns) return { token: IMPORT_TOKEN, source: null, columns, needsColumns, count: 0, from: null, to: null, skipped: {}, categories: [] }
  return {
    token: IMPORT_TOKEN, source: 'ZENMONEY', columns, needsColumns, count: 1240, from: '2024-01-01', to: daysAgo(1),
    skipped: { TRANSFER: 30, CURRENCY: 8 },
    categories: [
      { key: 'EXPENSE:продукты', name: 'Продукты', type: 'EXPENSE', count: 620, existingId: 'Продукты' },
      { key: 'EXPENSE:кофейни', name: 'Кофейни', type: 'EXPENSE', count: 180, existingId: null },
      { key: 'EXPENSE:собака', name: 'Собака', type: 'EXPENSE', count: 40, existingId: null },
      { key: 'INCOME:зарплата', name: 'Зарплата', type: 'INCOME', count: 400, existingId: 'Зарплата' },
    ],
  }
}

function importsRoute(method: string, itemId: string | undefined, action: string | undefined, body: string): MockResponse {
  if (itemId === 'preview') return ok(importPreview(body.includes(UNKNOWN_FILE_MARK)), VOICE_DELAY_MS)
  if (itemId === 'batches') return { status: NO_CONTENT_STATUS, body: null }
  if (action === 'columns' || method === 'GET') return ok(importPreview(false))
  importsCommitted += 1
  const result: ImportResult = { importId: `batch-${importsCommitted}`, count: 1180, createdCategories: 2, from: '2024-01-01', to: daysAgo(1) }
  return { status: 201, body: result }
}

function debtsRoute(groupId: string, method: string, itemId: string | undefined, action: string | undefined, body: string): MockResponse {
  if (method === 'GET') return ok(debtsOf(groupId))
  if (itemId === 'reminders') {
    const { userId } = JSON.parse(body) as { userId: number }
    if (remindedDebtors.has(userId)) return failure(429, 'REMINDER_TOO_SOON', 'Уже напомнили сегодня.')
    remindedDebtors.add(userId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  if (method === 'DELETE' && action) {
    debts = { ...debts, history: debts.history.filter((settlement) => settlement.id !== action) }
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const input = JSON.parse(body) as { fromId: number; toId: number; amount: string }
  const otherId = input.fromId === 1 ? input.toId : input.fromId
  const name = (id: number) => MEMBERS.find((member) => member.userId === id)?.name ?? ''
  const settlement: Settlement = { id: `s-${debts.history.length + 1}`, ...input, fromName: name(input.fromId), toName: name(input.toId), date: daysAgo(0), canUndo: true }
  const signed = input.fromId === 1 ? Number(input.amount) : -Number(input.amount)
  const mine = debts.mine
    .map((debt) => (debt.userId === otherId ? { ...debt, amount: String(Number(debt.amount) + signed) } : debt))
    .filter((debt) => Number(debt.amount) !== 0)
  debts = { ...debts, mine, balance: String(mine.reduce((total, debt) => total + Number(debt.amount), 0)), history: [settlement, ...debts.history] }
  return { status: 201, body: settlement }
}

function voiceResult(groupId: string): VoiceResult {
  const known = categoriesOf(groupId).find((category) => category.type === 'EXPENSE')
  return {
    operations: [
      { type: 'EXPENSE', amount: '2000.0', categoryId: known?.id ?? null, categoryName: known?.name ?? null, categoryIcon: known?.icon ?? null, isNewCategory: false, operationDate: daysAgo(0), description: null },
      { type: 'EXPENSE', amount: '1500.0', categoryId: null, categoryName: 'Кафе', categoryIcon: '☕', isNewCategory: true, operationDate: daysAgo(1), description: 'капучино' },
    ],
  }
}

const ASK_SUGGESTIONS: AskSuggestions = {
  questions: ['Сколько на продукты в этом месяце?', 'На продукты больше, чем в прошлом месяце?', 'Куда ушли деньги?', 'Уложусь в бюджет на такси?'],
  topics: [
    { topic: 'SUM', title: 'Сколько', questions: ['Сколько на продукты в этом месяце?', 'Сколько на такси в этом месяце?', 'Сколько я потратил в прошлом месяце?'] },
    { topic: 'COMPARE', title: 'Сравнить', questions: ['На продукты больше, чем в прошлом месяце?', 'Сравни с прошлым месяцем'] },
    { topic: 'WHERE', title: 'Куда ушло', questions: ['Куда ушли деньги?', 'Кто сколько потратил?', 'Самые крупные траты'] },
    { topic: 'BUDGETS', title: 'Бюджеты и остаток', questions: ['Уложусь в бюджет на такси?', 'Сколько можно тратить в день?', 'Где перерасход?'] },
    { topic: 'RECURRING', title: 'Подписки', questions: ['Сколько я плачу за подписки?', 'Какие платежи скоро?'] },
  ],
}

function answerTo(text: string): AnswerCard {
  if (UNKNOWN_QUESTION.test(text)) {
    return {
      title: 'Пока не умею это 🙂', headline: null, lines: ['Я отвечаю про твои траты: суммы, сравнения, бюджеты, подписки. Попробуй:'],
      bars: [], rows: [], followUps: ASK_SUGGESTIONS.questions.slice(0, 3), link: null, understood: false,
    }
  }
  return {
    title: '🛒 Продукты · Ноябрь',
    headline: '48 500 ₸',
    lines: ['на 12% больше, чем 43 300 ₸ в прошлый раз', 'Операций: 14'],
    bars: [
      { label: 'Сентябрь', value: '39800', current: false },
      { label: 'Октябрь', value: '43300', current: false },
      { label: 'Ноябрь', value: '48500', current: true },
    ],
    rows: [
      { icon: '🛒', label: 'Магнум', value: '21 300 ₸', note: '6 раз' },
      { icon: '🛒', label: 'Small', value: '12 700 ₸', note: '5 раз' },
    ],
    followUps: ['А в прошлом месяце?', 'Самые крупные траты', 'Где траты выросли?'],
    link: { screen: 'REPORTS', month: daysAgo(0).slice(0, 7), search: null },
    understood: true,
  }
}

function typedVoiceResult(groupId: string, body: string): VoiceResult {
  const { text } = JSON.parse(body) as { text: string }
  return NUMBER_IN_TEXT.test(text) ? { operations: voiceResult(groupId).operations.slice(0, 1) } : { operations: [], answer: answerTo(text) }
}

function askRoute(method: string, itemId: string | undefined, body: string): MockResponse {
  if (method === 'GET' && itemId === 'suggestions') return ok(ASK_SUGGESTIONS)
  return ok(answerTo((JSON.parse(body) as { text: string }).text), VOICE_DELAY_MS)
}

function groupRoute(path: string, query: URLSearchParams, scenario: string, method: string, body: string): MockResponse | null {
  const match = GROUP_ROUTE.exec(path)
  if (!match || !groups.some((group) => group.id === match[1])) return null
  const [, groupId, resource, itemId, action, subId] = match
  if (resource === undefined) return mutateGroup(groupId, method, body)
  if (resource === 'categories' && itemId && action === 'limit') return setLimit(groupId, decodeURIComponent(itemId), body)
  if (resource === 'budgets') return ok(budgetsOf(groupId))
  if (resource === 'category-rules') return categoryRulesRoute(groupId, method, itemId)
  if (resource === 'export') return ok({ count: operations[groupId].length })
  if (resource === 'recurring') return recurringRoute(groupId, method, itemId, body)
  if (resource === 'ask') return askRoute(method, itemId, body)
  if (resource === 'debts') return debtsRoute(groupId, method, itemId, subId, body)
  if (resource === 'loans') return loansRoute(groupId, method, itemId, action, subId, body)
  if (resource === 'imports') return importsRoute(method, itemId, action, body)
  if (resource === 'leave' || resource === 'bans' || (resource === 'members' && method === 'DELETE')) return membershipRoute(groupId, resource, method, itemId, query)
  if (resource === 'tags') return ok(['отпуск', 'ремонт', 'подарки'])
  if (resource === 'notices') return ok(replaceGroup(groupId, { noticeLevel: (JSON.parse(body) as { level: GroupNoticeLevel }).level }))
  if (resource === 'voice' && itemId === 'text') return ok(typedVoiceResult(groupId, body), VOICE_DELAY_MS)
  if (resource === 'voice' && itemId === 'amount') return ok({ amount: '475000' }, VOICE_DELAY_MS)
  if (resource === 'accounts' && action === 'reconcile') return reconcileRoute(groupId, itemId, body)
  if (resource === 'accounts') return accountsRoute(groupId, method, itemId, action, body, query)
  if (resource === 'operations' && action === 'account') return moveOperation(groupId, itemId, body)
  if (resource === 'operations' && method !== 'GET') return mutateOperation(groupId, method, itemId, body)
  if (resource === 'operations' && itemId) return findOperation(groupId, itemId)
  if (resource === 'categories' && method !== 'GET') return mutateCategory(groupId, method, itemId && decodeURIComponent(itemId), body)
  const empty = scenario === EMPTY_SCENARIO
  if (resource.startsWith('reports/')) return reportRoute(groupId, resource.slice('reports/'.length), query)
  switch (resource) {
    case 'activate':
      activeGroupId = groupId
      return { status: NO_CONTENT_STATUS, body: null }
    case 'balance':
      return ok(empty ? { ...balanceOf(groupId), income: '0', expense: '0', total: groupOf(groupId).initialBalance } : balanceOf(groupId))
    case 'summary':
      return ok(empty ? emptySummary(groupId) : summaryOf(groupId, query.getAll('accountIds')))
    case 'categories':
      return ok(categoriesOf(groupId))
    case 'members':
      return ok(membersOf(groupId))
    case 'invite':
      return ok({ inviteToken: `K7Q2${groupId.slice(-5)}`, url: `${BOT_LINK}K7Q2${groupId.slice(-5)}` })
    case 'voice':
      return ok(scenario === QUESTION_SCENARIO ? { operations: [], answer: answerTo('') } : voiceResult(groupId), VOICE_DELAY_MS)
    case 'initial-balance':
      return ok(replaceGroup(groupId, { initialBalance: (JSON.parse(body) as { amount: string }).amount }))
    default:
      return empty ? ok({ items: [], page: 0, size: DEFAULT_PAGE_SIZE, totalItems: 0 }) : operationsResponse(groupId, query)
  }
}

let recurringPayments: RecurringPayment[] = [
  { id: 'rec-1', type: 'EXPENSE', amount: '3500', categoryId: 'Развлечения', categoryName: 'Развлечения', categoryIcon: '🎬', description: 'Netflix',
    unit: 'MONTH', interval: 1, startDate: daysAgo(20), endDate: null, nextDate: daysAgo(-10), mode: 'AUTO', active: true, monthlyAmount: '3500.00' },
  { id: 'rec-2', type: 'INCOME', amount: '450000', categoryId: 'Зарплата', categoryName: 'Зарплата', categoryIcon: '💰', description: null,
    unit: 'MONTH', interval: 1, startDate: daysAgo(3), endDate: null, nextDate: daysAgo(-27), mode: 'REMIND', active: true, monthlyAmount: '450000.00' },
  { id: 'rec-3', type: 'EXPENSE', amount: '24000', categoryId: 'Развлечения', categoryName: 'Развлечения', categoryIcon: '🎬', description: 'Яндекс Плюс',
    unit: 'YEAR', interval: 1, startDate: daysAgo(100), endDate: null, nextDate: daysAgo(-265), mode: 'AUTO', active: false, monthlyAmount: '2000.00' },
]

function recurringRoute(groupId: string, method: string, paymentId: string | undefined, body: string): MockResponse {
  if (method === 'DELETE') {
    recurringPayments = recurringPayments.filter((payment) => payment.id !== paymentId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  if (method === 'PATCH' && paymentId) {
    recurringPayments = recurringPayments.map((payment) => (payment.id === paymentId ? { ...payment, active: (JSON.parse(body) as { active: boolean }).active } : payment))
    return ok(recurringPayments.find((payment) => payment.id === paymentId) ?? null)
  }
  if (method === 'POST' || method === 'PUT') {
    const input = JSON.parse(body) as Omit<RecurringPayment, 'id' | 'categoryName' | 'categoryIcon' | 'nextDate' | 'active' | 'monthlyAmount'>
    const category = categoriesOf(groupId).find((candidate) => candidate.id === input.categoryId)
    const payment: RecurringPayment = {
      ...input, id: paymentId ?? `rec-${recurringPayments.length + 1}`, categoryName: category?.name ?? '', categoryIcon: category?.icon ?? '📌',
      nextDate: input.startDate, active: true, monthlyAmount: input.amount,
    }
    recurringPayments = paymentId ? recurringPayments.map((existing) => (existing.id === paymentId ? payment : existing)) : [...recurringPayments, payment]
    return ok(payment)
  }
  const active = recurringPayments.filter((payment) => payment.active)
  const monthly = (type: RecurringPayment['type']) => String(active.filter((payment) => payment.type === type).reduce((total, payment) => total + Number(payment.monthlyAmount), 0))
  return ok({ items: recurringPayments, monthlyExpense: monthly('EXPENSE'), monthlyIncome: monthly('INCOME'), activeByMe: active.length })
}

const forgottenRules = new Set<string>()

function categoryRulesRoute(groupId: string, method: string, ruleId: string | undefined): MockResponse {
  if (method === 'DELETE' && ruleId) {
    forgottenRules.add(ruleId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const groceries = categoriesOf(groupId).find((category) => category.name === 'Продукты')
  if (!groceries) return ok([])
  return ok([{ id: `${groupId}-magnum`, place: 'магнум', categoryId: groceries.id, categoryName: groceries.name, categoryIcon: groceries.icon }]
    .filter((rule) => !forgottenRules.has(rule.id)))
}

function replaceGroup(groupId: string, changes: Partial<Group>): Group {
  groups = groups.map((group) => (group.id === groupId ? { ...group, ...changes } : group))
  return { ...groupOf(groupId), isActive: groupId === activeGroupId }
}

function mutateGroup(groupId: string, method: string, body: string): MockResponse {
  if (method === 'DELETE') {
    groups = groups.filter((group) => group.id !== groupId)
    if (activeGroupId === groupId) activeGroupId = PERSONAL_GROUP_ID
    return { status: NO_CONTENT_STATUS, body: null }
  }
  return ok(replaceGroup(groupId, JSON.parse(body) as Partial<Group>))
}

function createGroup(body: string): MockResponse {
  const input = JSON.parse(body) as { name: string; currency: Currency }
  const name = input.name.trim()
  if (groups.some((group) => group.isOwner && group.name === name)) return failure(CONFLICT_STATUS, 'GROUP_DUPLICATE', `Группа «${name}» у вас уже есть.`)
  createdGroups += 1
  const id = `${GROUP_ID_PREFIX}${String(createdGroups).padStart(GROUP_ID_DIGITS, '0')}`
  const created: Group = { id, name, type: 'SHARED', currency: input.currency, isOwner: true, isActive: true, memberCount: 1, initialBalance: '0', monthStartDay: 1, noticeLevel: 'ALL', splitExpenses: false, splitDefault: 'MINE' }
  groups = [...groups, created]
  operations[id] = []
  activeGroupId = id
  return { status: CREATED_STATUS, body: created }
}

let reminders: Reminder[] = [
  { id: 'rem-1', name: 'Записать траты за день', icon: '💸', isActive: true, frequencyType: 'DAILY', customInterval: null, hour: 21, minute: 0, dayOfWeek: null, dayOfMonth: null, monthOfYear: null, nextFireTime: new Date().toISOString() },
  { id: 'rem-2', name: 'Оплатить интернет', icon: '📱', isActive: true, frequencyType: 'MONTHLY', customInterval: null, hour: 10, minute: 0, dayOfWeek: null, dayOfMonth: 5, monthOfYear: null, nextFireTime: new Date().toISOString() },
  { id: 'rem-3', name: 'Итоги недели', icon: '📊', isActive: false, frequencyType: 'WEEKLY', customInterval: null, hour: 20, minute: 0, dayOfWeek: 'SUNDAY', dayOfMonth: null, monthOfYear: null, nextFireTime: new Date().toISOString() },
]
let createdReminders = 0

function reminderRoute(reminderId: string | undefined, method: string, body: string): MockResponse {
  if (reminderId === undefined) {
    if (method === 'GET') return ok(reminders)
    createdReminders += 1
    const input = JSON.parse(body) as ReminderInput
    const created: Reminder = { ...input, id: `rem-new-${createdReminders}`, icon: input.icon ?? DEFAULT_REMINDER_ICON, isActive: true, nextFireTime: new Date().toISOString() }
    reminders = [...reminders, created]
    return { status: CREATED_STATUS, body: created }
  }
  if (method === 'DELETE') {
    reminders = reminders.filter((reminder) => reminder.id !== reminderId)
    return { status: NO_CONTENT_STATUS, body: null }
  }
  const changes = JSON.parse(body) as Partial<Reminder>
  reminders = reminders.map((reminder) => (reminder.id === reminderId ? { ...reminder, ...changes, icon: changes.icon ?? reminder.icon } : reminder))
  return ok(reminders.find((reminder) => reminder.id === reminderId) ?? null)
}

const MOCK_PAYMENT_TOKEN = 'mock-9fK2xQ7pLm4tR8vW'
let paymentHookEnabled = false

function completeOnboarding(scenario: string, body: string): MockResponse {
  const choice = JSON.parse(body) as { language: string; currency: Currency; initialBalance?: string }
  profile.language = choice.language
  setupDone.add(scenario)
  activeGroupId = PERSONAL_GROUP_ID
  operations[PERSONAL_GROUP_ID] = []
  accounts[PERSONAL_GROUP_ID] = []
  replaceGroup(PERSONAL_GROUP_ID, { currency: choice.currency, initialBalance: choice.initialBalance ?? '0' })
  return meScenarios[scenario]()
}

export function route(path: string, query: URLSearchParams, scenario: string, method: string, body: string): MockResponse | null {
  if (path === '/me') {
    if (method === 'PATCH') {
      const changes = JSON.parse(body) as { language?: string }
      Object.assign(profile, changes)
      if (changes.language) setupDone.add(scenario)
    }
    return meScenarios[scenario]()
  }
  if (path === '/feedback') return { status: NO_CONTENT_STATUS, body: null }
  if (path === '/me/onboarding') return completeOnboarding(scenario, body)
  if (path === '/me/hints') {
    const { hint } = JSON.parse(body) as { hint: AppHint }
    if (!profile.seenHints.includes(hint)) profile.seenHints.push(hint)
    return meScenarios[scenario]()
  }
  if (path === '/me/digests') {
    const { kind, muted } = JSON.parse(body) as { kind: DigestKind; muted: boolean }
    profile.mutedDigests = muted ? [...new Set([...profile.mutedDigests, kind])] : profile.mutedDigests.filter((candidate) => candidate !== kind)
    return meScenarios[scenario]()
  }
  if (path === '/me/payment-hook') {
    if (method === 'DELETE') {
      paymentHookEnabled = false
      return { status: NO_CONTENT_STATUS, body: null }
    }
    if (method === 'POST') {
      paymentHookEnabled = true
      return ok({ token: MOCK_PAYMENT_TOKEN })
    }
    return ok({ enabled: paymentHookEnabled })
  }
  if (path === '/groups') {
    if (method === 'POST') return createGroup(body)
    return ok(groups.map((group) => ({ ...group, isActive: group.id === activeGroupId })))
  }
  const reminder = REMINDER_ROUTE.exec(path)
  if (reminder) return reminderRoute(reminder[1], method, body)
  return groupRoute(path, query, scenario, method, body)
}

function readBody(request: IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = ''
    request.on('data', (chunk: Buffer) => { body += chunk.toString() })
    request.on('end', () => resolve(body))
  })
}

function scenarioOf(request: IncomingMessage): string {
  const referer = request.headers.referer
  const name = referer ? new URL(referer).searchParams.get(SCENARIO_PARAM) : null
  return name && name in meScenarios ? name : DEFAULT_SCENARIO
}

function respond(response: ServerResponse, { status, body, delayMs = RESPONSE_DELAY_MS }: MockResponse) {
  setTimeout(() => {
    response.statusCode = status
    if (body === null) {
      response.end()
      return
    }
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify(body))
  }, delayMs)
}

export function mockApi(): Plugin {
  return {
    name: 'money-manager-mock-api',
    configureServer(server) {
      server.middlewares.use(API_PREFIX, async (request, response, next) => {
        if (request.headers.authorization?.startsWith(`${AUTH_SCHEME} `) !== true) {
          respond(response, unauthorized)
          return
        }
        const [path, search] = (request.url ?? '').split('?')
        const method = request.method ?? 'GET'
        const body = method === 'GET' ? '' : await readBody(request)
        const mock = route(path, new URLSearchParams(search), scenarioOf(request), method, body)
        if (mock === null) {
          next()
          return
        }
        respond(response, mock)
      })
    },
  }
}

import { test } from '@e2e-dev/web'
import { expect } from 'e2e'
import type { Budget, Debts, RecurringList } from '../../src/api/types.ts'
import { Api, categoryNamed, newUserId, openAs, seedGroup } from './session.ts'

test('a monthly budget set in the app is tracked by the server', async ({ app, screen, agent }) => {
  const api = new Api(app.baseUrl, newUserId())
  const { group, categories } = await seedGroup(api)
  const today = new Date().toISOString().slice(0, 10)
  await api.post(`/groups/${group.id}/operations`, { type: 'EXPENSE', amount: '40000', categoryId: categoryNamed(categories, 'Продукты').id, operationDate: today, description: null })
  await openAs(app, screen, api.userId)
  await agent.act('open the categories screen from the «Ещё» tab, open «Продукты» and set its monthly limit to {limit}, then save', { params: { limit: '50000' } })
  await expect.poll(async () => (await api.json<Budget[]>(`/groups/${group.id}/budgets`)).map((budget) => [budget.name, Number(budget.limit), Number(budget.spent)])).toEqual([['Продукты', 50000, 40000]])
  await agent.act('go back to the home screen and start a new expense of {amount} in «Продукты» and open the category sheet from the «Категория» chip', { params: { amount: '15000' } })
  await agent.assert('the category sheet shows a warning that the expense goes over the «Продукты» limit: «+5 000 ₸ сверх лимита» with «Продукты, лимит 50 000 ₸» under it')
})

test('a recurring payment created in the app is stored on the server', async ({ app, screen, agent }) => {
  const api = new Api(app.baseUrl, newUserId())
  const { group, categories } = await seedGroup(api)
  await openAs(app, screen, api.userId)
  await agent.act('open recurring payments from the «Ещё» tab and add a monthly expense of {amount} ₸ in «Такси» named {name}', { params: { amount: '25000', name: 'Абонемент' } })
  await expect.poll(async () => (await api.json<RecurringList>(`/groups/${group.id}/recurring`)).items.length).toBe(1)
  const [payment] = (await api.json<RecurringList>(`/groups/${group.id}/recurring`)).items
  expect(payment).toMatchObject({ type: 'EXPENSE', unit: 'MONTH', categoryId: categoryNamed(categories, 'Такси').id })
  expect(Number(payment.amount)).toBe(25000)
})

test('a reminder created in the app is stored on the server', async ({ app, screen, agent }) => {
  const api = new Api(app.baseUrl, newUserId())
  await seedGroup(api)
  await openAs(app, screen, api.userId)
  await agent.act('open reminders from the «Ещё» tab and create a daily reminder at 21:00 named {name}', { params: { name: 'Записать траты' } })
  await expect.poll(async () => (await api.json<{ name: string; hour: number; frequencyType: string }[]>('/notifications')).some((reminder) => reminder.name === 'Записать траты' && reminder.hour === 21 && reminder.frequencyType === 'DAILY')).toBe(true)
})

test('every new user gets a daily spending reminder at nine in the evening', async ({ app }) => {
  const api = new Api(app.baseUrl, newUserId())
  await seedGroup(api)

  const reminders = await api.json<{ name: string; hour: number; minute: number; frequencyType: string; isActive: boolean }[]>('/notifications')

  expect(reminders.map((reminder) => [reminder.name, reminder.hour, reminder.minute, reminder.frequencyType, reminder.isActive])).toEqual([['Записать траты за день', 21, 0, 'DAILY', true]])
})

test('a personal loan is recorded and repaid', async ({ app, screen, agent }) => {
  const api = new Api(app.baseUrl, newUserId())
  const { group } = await seedGroup(api)
  await openAs(app, screen, api.userId)
  await agent.act('open debts and record that {person} owes me {amount} ₸', { params: { person: 'Ерлан', amount: '20000' } })
  const loans = async () => (await api.json<Debts>(`/groups/${group.id}/debts`)).loans
  await expect.poll(async () => (await loans()).map((loan) => `${loan.person}:${Number(loan.remaining)}`)).toEqual(['Ерлан:20000'])
  await agent.act('mark that Ерлан returned the whole debt')
  await expect.poll(async () => (await loans()).map((loan) => Number(loan.remaining)).filter((remaining) => remaining > 0)).toEqual([])
})

import type { MonthSummary } from '../api/types'
import { parseLocalDate, toIsoDate } from '../format'

export interface DayBar {
  date: string
  total: number
  isToday: boolean
  isFuture: boolean
}

export interface TodaySpend {
  spent: number
  norm: number | null
}

const nextDay = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)

export function periodDates(from: string, to: string): string[] {
  const dates: string[] = []
  for (let day = parseLocalDate(from); toIsoDate(day) <= to; day = nextDay(day)) dates.push(toIsoDate(day))
  return dates
}

export function dayBars(summary: MonthSummary, today: Date): DayBar[] {
  const todayIso = toIsoDate(today)
  const totals = new Map(summary.dailyExpense.map((day) => [day.date, Number(day.total)]))
  return periodDates(summary.from, summary.to).map((date) => ({
    date,
    total: totals.get(date) ?? 0,
    isToday: date === todayIso,
    isFuture: date > todayIso,
  }))
}

export function daysLeft(summary: MonthSummary, today: Date): number {
  return periodDates(summary.from, summary.to).filter((date) => date >= toIsoDate(today)).length
}

export function todaySpend(summary: MonthSummary, today: Date): TodaySpend {
  const todayIso = toIsoDate(today)
  const spent = Number(summary.dailyExpense.find((day) => day.date === todayIso)?.total ?? 0)
  if (Number(summary.income) <= 0) return { spent, norm: null }
  const spentBefore = Number(summary.expense) - spent
  const remainingDays = Math.max(1, daysLeft(summary, today))
  return { spent, norm: Math.max(0, Math.floor((Number(summary.income) - spentBefore) / remainingDays)) }
}

import { formatDayLabel, toIsoDate } from '../format'
import { strings } from '../strings'

export function dateChipLabel(date: string, quickDates: string[], language: string): string {
  const daysAgo = quickDates.indexOf(date)
  return daysAgo >= 0 ? strings.quickDate(daysAgo) : formatDayLabel(date, new Date(), language)
}

const QUICK_DAYS_AGO = [0, 1, 2]

function daysBefore(daysAgo: number): Date {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo)
}

export const quickDateOptions = (): string[] => QUICK_DAYS_AGO.map((daysAgo) => toIsoDate(daysBefore(daysAgo)))

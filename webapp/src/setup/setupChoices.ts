import type { Currency } from '../api/types'
import { DEFAULT_LANGUAGE, isLanguage, type Language } from '../i18n/languages'

export const SETUP_STEPS = ['language', 'currency', 'amount'] as const
export const LANGUAGE_ONLY_STEPS = ['language'] as const

export type SetupStep = (typeof SETUP_STEPS)[number]

export const QUICK_CURRENCIES = ['KZT', 'USD', 'RUB', 'EUR', 'KGS'] as const satisfies Currency[]

export const isQuickCurrency = (currency: Currency): boolean => (QUICK_CURRENCIES as readonly Currency[]).includes(currency)

const STARTING_CURRENCIES: Record<Language, Currency> = { ru: 'KZT', kk: 'KZT', en: 'USD' }

export const LANGUAGE_BADGES: Record<Language, string> = { ru: 'RU', kk: 'KZ', en: 'EN' }

export const languageOf = (code: string): Language => (isLanguage(code) ? code : DEFAULT_LANGUAGE)

export const startingCurrency = (language: Language): Currency => STARTING_CURRENCIES[language]

const MIN_FILL_PERCENT = 12
const MAX_FILL_PERCENT = 92
const FILL_PER_DECADE = 11

export function fillPercent(amount: number): number {
  if (amount <= 0) return 0
  return Math.min(MAX_FILL_PERCENT, Math.round(MIN_FILL_PERCENT + Math.log10(amount) * FILL_PER_DECADE))
}

import { BANK_CATALOG, type CatalogBank } from './bankCatalog'

const LOGO_FOLDER = `${import.meta.env.BASE_URL}banks/`
const LOGO_EXTENSION = '.webp'
const BANK_WORDS = new Set(['bank', 'банк', 'банкі'])
const WORD_SEPARATOR = /[^\p{L}\p{N}]+/u
const SEARCH_LIMIT = 8

export const normalizeBank = (text: string): string =>
  text.toLowerCase().split(WORD_SEPARATOR).filter((word) => word !== '' && !BANK_WORDS.has(word)).join('')

const keysOf = (bank: CatalogBank): string[] => [bank.name, ...bank.aliases].map(normalizeBank).filter((key) => key !== '')

const BY_KEY = new Map(BANK_CATALOG.flatMap((bank) => keysOf(bank).map((key) => [key, bank] as const)))

export const catalogBankOf = (name: string): CatalogBank | null => BY_KEY.get(normalizeBank(name)) ?? null

export const logoOf = (bank: CatalogBank): string => `${LOGO_FOLDER}${bank.id}${LOGO_EXTENSION}`

export const bankLogo = (name: string): string | null => {
  const bank = catalogBankOf(name)
  return bank ? logoOf(bank) : null
}

export function searchBanks(query: string): CatalogBank[] {
  const needle = normalizeBank(query)
  if (needle === '') return BANK_CATALOG.slice(0, SEARCH_LIMIT)
  const matches = BANK_CATALOG.filter((bank) => keysOf(bank).some((key) => key.includes(needle)))
  const startsWith = (bank: CatalogBank) => keysOf(bank).some((key) => key.startsWith(needle))
  return [...matches.filter(startsWith), ...matches.filter((bank) => !startsWith(bank))].slice(0, SEARCH_LIMIT)
}

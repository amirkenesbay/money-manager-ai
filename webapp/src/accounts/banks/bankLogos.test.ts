import { describe, expect, it } from 'vitest'
import { BANK_CATALOG } from './bankCatalog'
import { bankLogo, catalogBankOf, logoOf, searchBanks } from './bankLogos'

const LOGO_FILES = Object.keys(import.meta.glob('../../../public/banks/*.webp')).map((path) => path.replace('../../../public', ''))

describe('bank logos', () => {
  it('matches account bank names written in different ways', () => {
    expect(catalogBankOf('Kaspi')?.id).toBe('kaspi')
    expect(catalogBankOf('Kaspi Bank')?.id).toBe('kaspi')
    expect(catalogBankOf('каспи')?.id).toBe('kaspi')
    expect(catalogBankOf('Тинькофф')?.id).toBe('tbank')
    expect(catalogBankOf('Halyk Bank')?.id).toBe('halyk')
  })

  it('does not match unknown or empty names', () => {
    expect(catalogBankOf('Мой банк')).toBeNull()
    expect(catalogBankOf('Банк')).toBeNull()
    expect(bankLogo('Наличные')).toBeNull()
  })

  it('has a logo file and a unique id for every catalog bank', () => {
    expect(BANK_CATALOG.filter((bank) => !LOGO_FILES.includes(logoOf(bank))).map((bank) => bank.id)).toEqual([])
    expect(new Set(BANK_CATALOG.map((bank) => bank.id)).size).toBe(BANK_CATALOG.length)
  })

  it('puts prefix matches first', () => {
    expect(searchBanks('al').map((bank) => bank.id).slice(0, 3)).toEqual(['alatau', 'alfa', 'alif'])
    expect(searchBanks('').length).toBeGreaterThan(0)
  })
})

import type { Currency } from '../../currencies'
import { BANK_CATALOG, type BankRegion, type CatalogBank } from './bankCatalog'
import { logoOf } from './bankLogos'

export const BANK_REGIONS: BankRegion[] = ['kz', 'ru', 'cis', 'world', 'wallet', 'crypto']

const DEFAULT_REGION: BankRegion = 'world'
const KAZAKHSTAN_LEADER = 'kaspi'
const OTHER_LEADER = 'sber'
const FIND_STACK_REST = ['revolut', 'tether']
const DEFAULT_HOME_BANKS = ['revolut', 'wise']

const HOME_REGIONS: Record<string, BankRegion> = {
  KZT: 'kz', RUB: 'ru',
  KGS: 'cis', BYN: 'cis', UZS: 'cis', UAH: 'cis', GEL: 'cis', AMD: 'cis', AZN: 'cis', TJS: 'cis', TMT: 'cis', MDL: 'cis',
}

const HOME_BANKS: Record<string, string[]> = {
  KZT: ['kaspi', 'halyk'],
  RUB: ['sber', 'tbank'],
  KGS: ['mbank', 'optima'],
  UZS: ['uzum', 'kapitalbank'],
  UAH: ['monobank', 'privat24'],
  GEL: ['tbc', 'bog'],
  AMD: ['ameria'],
  BYN: ['belarusbank'],
  AZN: ['abb'],
  TJS: ['alif'],
}

const BY_ID = new Map(BANK_CATALOG.map((bank) => [bank.id, bank]))

const banksById = (ids: string[]): CatalogBank[] => ids.flatMap((id) => BY_ID.get(id) ?? [])

export const homeRegionOf = (currency: Currency): BankRegion => HOME_REGIONS[currency] ?? DEFAULT_REGION

export const regionOrder = (currency: Currency): BankRegion[] => {
  const home = homeRegionOf(currency)
  return [home, ...BANK_REGIONS.filter((region) => region !== home)]
}

export const banksOfRegion = (region: BankRegion): CatalogBank[] => BANK_CATALOG.filter((bank) => bank.region === region)

export const homeBanksOf = (currency: Currency): CatalogBank[] => banksById(HOME_BANKS[currency] ?? DEFAULT_HOME_BANKS)

export const findStackOf = (currency: Currency): string[] =>
  banksById([currency === 'KZT' ? OTHER_LEADER : KAZAKHSTAN_LEADER, ...FIND_STACK_REST]).map(logoOf)

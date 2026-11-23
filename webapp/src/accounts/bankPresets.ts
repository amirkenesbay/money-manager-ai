import type { AccountColor, Currency } from '../api/types'
import { strings } from '../strings'
import type { Bank, PresetBank } from './accountLook'
import { catalogBankOf } from './banks/bankLogos'
import { homeBanksOf } from './banks/bankRegions'

const CASH_COLOR: AccountColor = 'ORANGE'

export function presetsOf(banks: Bank[], currency: Currency): PresetBank[] {
  const existing = banks.map((bank) => ({ bank: bank.name, color: bank.color }))
  const home = homeBanksOf(currency).map((bank) => ({ bank: bank.name, color: bank.color }))
  const all = [...existing, ...home, { bank: strings.accountCash, color: CASH_COLOR }]
  return all.filter((preset, index) => all.findIndex((other) => other.bank === preset.bank) === index)
}

export function withPicked(presets: PresetBank[], bank: string): PresetBank[] {
  const picked = catalogBankOf(bank)
  if (!picked || presets.some((preset) => preset.bank === bank)) return presets
  return [{ bank, color: picked.color }, ...presets]
}

import { describe, expect, it } from 'vitest'
import { BANK_REGIONS, banksOfRegion, findStackOf, homeBanksOf, homeRegionOf, regionOrder } from './bankRegions'

const idsOf = (currency: Parameters<typeof homeBanksOf>[0]) => homeBanksOf(currency).map((bank) => bank.id)

describe('bank regions', () => {
  it('maps a currency to its home region', () => {
    expect(homeRegionOf('KZT')).toBe('kz')
    expect(homeRegionOf('RUB')).toBe('ru')
    expect(homeRegionOf('UZS')).toBe('cis')
    expect(homeRegionOf('USD')).toBe('world')
  })

  it('puts the home region first and keeps the others in order', () => {
    expect(regionOrder('RUB')).toEqual(['ru', 'kz', 'cis', 'world', 'wallet', 'crypto'])
    expect(regionOrder('USD').slice().sort()).toEqual(BANK_REGIONS.slice().sort())
  })

  it('lists catalog banks of a region', () => {
    expect(banksOfRegion('ru').every((bank) => bank.region === 'ru')).toBe(true)
  })

  it('suggests home banks by currency', () => {
    expect(idsOf('KZT')).toEqual(['kaspi', 'halyk'])
    expect(idsOf('RUB')).toEqual(['sber', 'tbank'])
    expect(idsOf('UZS')).toEqual(['uzum', 'kapitalbank'])
    expect(idsOf('USD')).toEqual(['revolut', 'wise'])
  })

  it('shows three logos in the find stack', () => {
    expect(findStackOf('KZT')).toHaveLength(3)
    expect(findStackOf('KZT')[0]).toContain('sber')
    expect(findStackOf('USD')[0]).toContain('kaspi')
  })
})

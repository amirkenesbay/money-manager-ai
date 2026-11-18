import { render, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { groupAmountInput } from '../operation/amount'
import { formatMoney } from '../format'
import { MoneyFlow } from './MoneyFlow'

describe('live data', () => {
  it('groups thousands while the amount is typed', () => {
    expect(groupAmountInput('1500')).toBe('1 500')
    expect(groupAmountInput('1 5000')).toBe('15 000')
    expect(groupAmountInput('1234567,5')).toBe('1 234 567,5')
    expect(groupAmountInput('12a')).toBe('12a')
  })

  it('shows money in the app format and remembers it across remounts', async () => {
    render(<MoneyFlow amount={1000} currency="KZT" language="ru" memoryKey="remount" />).unmount()
    const view = render(<MoneyFlow amount={-1500.5} currency="KZT" language="ru" memoryKey="remount" />)

    await waitFor(() => expect(view.container.textContent).toBe(formatMoney('-1500.5', 'KZT', 'ru')))
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BankSearch } from './BankSearch'

const setup = (query = '') => {
  const onPick = vi.fn()
  const onQuery = vi.fn()
  render(<BankSearch query={query} currency="KZT" maxLength={30} onQuery={onQuery} onPick={onPick} />)
  return { onPick, onQuery }
}

describe('BankSearch', () => {
  it('opens on the home region with its banks', () => {
    setup()
    expect(screen.getByRole('tab', { name: 'Казахстан' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('button', { name: 'Kaspi' })).toBeInTheDocument()
  })

  it('switches region and picks a bank', async () => {
    const { onPick } = setup()
    await userEvent.click(screen.getByRole('tab', { name: 'Россия' }))
    await userEvent.click(screen.getByRole('button', { name: 'Сбер' }))
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ id: 'sber' }))
  })

  it('hides regions while searching', () => {
    setup('kas')
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.getByRole('button', { name: 'Kaspi' })).toBeInTheDocument()
  })
})

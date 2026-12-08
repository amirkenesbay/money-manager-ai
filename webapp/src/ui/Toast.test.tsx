import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IslandToast } from './Toast'

describe('IslandToast', () => {
  it('shows an operation as its amount with an undo button, keeping the title for screen readers', () => {
    const undo = vi.fn()
    render(<IslandToast toast={{ title: 'Сохранено', subject: { emoji: '🛒', label: '−5 000 ₸', money: true, change: 'saved' }, action: { label: 'Отменить', onClick: undo } }} />)

    expect(screen.getByText('−5 000 ₸')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Сохранено')
    fireEvent.click(screen.getByRole('button', { name: 'Отменить' }))
    expect(undo).toHaveBeenCalledOnce()
  })

  it('shows any other subject by its name, keeping the title for screen readers', () => {
    render(<IslandToast toast={{ title: 'Категория создана', subject: { emoji: '☕', label: 'Кофе', change: 'saved' } }} />)

    expect(screen.getByText('Кофе')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Категория создана')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers a retry on an error', () => {
    const retry = vi.fn()
    render(<IslandToast toast={{ tone: 'error', title: 'Нет сети', action: { label: 'Повторить', onClick: retry } }} />)

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(retry).toHaveBeenCalledOnce()
  })
})

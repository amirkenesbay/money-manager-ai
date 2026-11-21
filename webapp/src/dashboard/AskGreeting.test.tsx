import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AskGreeting } from './AskGreeting'

describe('AskGreeting', () => {
  it('opens the chat from the whole row', async () => {
    const onCompose = vi.fn()
    render(<AskGreeting onCompose={onCompose} />)

    await userEvent.click(screen.getByRole('button'))

    expect(onCompose).toHaveBeenCalledOnce()
  })
})

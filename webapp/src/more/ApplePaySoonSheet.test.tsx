import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { ApplePaySoonSheet } from './ApplePaySoonSheet'

describe('ApplePaySoonSheet', () => {
  it('says Apple Pay is coming soon and closes on the button', async () => {
    const onClose = vi.fn()
    render(<ApplePaySoonSheet language="ru" onClose={onClose} />)

    expect(screen.getByRole('heading', { name: strings.applePaySoonTitle })).toBeInTheDocument()
    expect(screen.getByText(strings.applePaySoonBody)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.applePaySoonAction }))

    expect(onClose).toHaveBeenCalled()
  })
})

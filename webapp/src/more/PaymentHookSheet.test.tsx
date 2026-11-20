import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { fetchPaymentHook, issuePaymentHook, revokePaymentHook } from './paymentHookApi'
import { PaymentHookSheet } from './PaymentHookSheet'

vi.mock('./paymentHookApi', () => ({
  fetchPaymentHook: vi.fn(),
  issuePaymentHook: vi.fn(),
  revokePaymentHook: vi.fn(),
  paymentHookUrl: () => 'https://app.test/api/v1/hooks/payment',
}))

const notify = vi.fn()
const onClose = vi.fn()

describe('PaymentHookSheet', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('turns Apple Pay on and shows the address, the key once and the steps', async () => {
    vi.mocked(fetchPaymentHook).mockResolvedValue({ enabled: false })
    vi.mocked(issuePaymentHook).mockResolvedValue({ token: 'k3y' })
    render(<PaymentHookSheet notify={notify} onClose={onClose} />)

    await userEvent.click(await screen.findByRole('button', { name: strings.paymentHookEnable }))

    expect(await screen.findByText('Bearer k3y')).toBeInTheDocument()
    expect(screen.getByText('https://app.test/api/v1/hooks/payment')).toBeInTheDocument()
    expect(screen.getByText(strings.paymentHookSteps[0])).toBeInTheDocument()
    expect(screen.getByText(strings.paymentHookKeyOnce)).toBeInTheDocument()
  })

  it('shows that it is on without the key and turns it off', async () => {
    vi.mocked(fetchPaymentHook).mockResolvedValue({ enabled: true })
    vi.mocked(revokePaymentHook).mockResolvedValue(undefined)
    render(<PaymentHookSheet notify={notify} onClose={onClose} />)

    expect(await screen.findByText(strings.paymentHookOn)).toBeInTheDocument()
    expect(screen.queryByText(/^Bearer /)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: strings.paymentHookDisable }))

    expect(revokePaymentHook).toHaveBeenCalled()
    expect(notify).toHaveBeenCalledWith({ title: strings.paymentHookDisabledToast })
    expect(onClose).toHaveBeenCalled()
  })
})

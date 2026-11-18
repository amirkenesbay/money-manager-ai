import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { operation } from '../test/fixtures'
import { OperationMenu } from './OperationMenu'

vi.mock('react-modal-sheet', () => import('../test/modalSheetMock'))

const renderMenu = (onMoveToAccount?: () => void) => {
  const onClose = vi.fn()
  render(<OperationMenu operation={operation()} currency="KZT" language="ru" onRepeat={vi.fn()} onRecurring={vi.fn()} onMoveToAccount={onMoveToAccount} onCopy={vi.fn()} onDelete={vi.fn()} onClose={onClose} />)
  return onClose
}

describe('OperationMenu', () => {
  it('moves the operation to another account and closes', async () => {
    const onMoveToAccount = vi.fn()
    const onClose = renderMenu(onMoveToAccount)

    await userEvent.click(screen.getByRole('button', { name: strings.moveToAccount }))

    expect(onMoveToAccount).toHaveBeenCalledOnce()
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('hides the move when there are no accounts', () => {
    renderMenu()

    expect(screen.queryByRole('button', { name: strings.moveToAccount })).not.toBeInTheDocument()
  })
})

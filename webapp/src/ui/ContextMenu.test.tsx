import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { ContextMenu } from './ContextMenu'

const ANCHOR = { top: 200, bottom: 260, left: 16, right: 374, width: 358, height: 60 }

function renderMenu() {
  const onClose = vi.fn()
  const onEdit = vi.fn()
  const onDelete = vi.fn()
  render(
    <>
      <button type="button">opener</button>
      <ContextMenu anchor={ANCHOR} preview={<span>lifted row</span>} onClose={onClose}
        items={[{ label: 'Edit', icon: null, onClick: onEdit }, { label: 'Remove', icon: null, tone: 'danger', onClick: onDelete }]} />
    </>,
  )
  return { onClose, onEdit, onDelete }
}

describe('ContextMenu', () => {
  it('lists the items as a menu and shows the lifted row', () => {
    renderMenu()

    expect(screen.getByRole('menu')).toBeInTheDocument()
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['Edit', 'Remove'])
    expect(screen.getByText('lifted row')).toBeInTheDocument()
  })

  it('focuses the first item', () => {
    renderMenu()

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()
  })

  it('closes and runs the item that was tapped', async () => {
    const { onClose, onDelete } = renderMenu()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Remove' }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('closes on Escape', async () => {
    const { onClose, onEdit } = renderMenu()

    await userEvent.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('closes when the dimmed screen is tapped', async () => {
    const { onClose, onEdit } = renderMenu()

    await userEvent.click(screen.getByRole('button', { name: strings.cancel }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(onEdit).not.toHaveBeenCalled()
  })

  it('gives focus back when it goes away', () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const { unmount } = render(<ContextMenu anchor={ANCHOR} items={[{ label: 'Edit', icon: null, onClick: vi.fn() }]} onClose={vi.fn()} />)

    unmount()

    expect(opener).toHaveFocus()
    opener.remove()
  })
})

import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { strings } from '../strings'
import { account } from '../test/fixtures'
import { TOAST_DURATION_MS } from '../ui/Toast'
import { deleteAccount } from './accountsApi'
import { useDeferredAccountDelete } from './useDeferredAccountDelete'

const toast = vi.hoisted(() => ({ show: vi.fn(), hide: vi.fn() }))

vi.mock('./accountsApi', () => ({ deleteAccount: vi.fn() }))
vi.mock('../ui/useToast', () => ({ useToast: () => toast }))

const GROUP_ID = 'group-1'
const kaspi = account()

describe('useDeferredAccountDelete', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.mocked(deleteAccount).mockReset().mockResolvedValue(undefined)
    toast.show.mockReset()
    toast.hide.mockReset()
  })

  afterEach(() => vi.useRealTimers())

  const setup = () => {
    const onDeleted = vi.fn()
    const hook = renderHook(() => useDeferredAccountDelete(GROUP_ID, onDeleted))
    return { ...hook, onDeleted }
  }

  it('hides the account at once and offers to undo', () => {
    const { result } = setup()

    act(() => result.current.remove(kaspi))

    expect(result.current.hiddenIds).toEqual([kaspi.id])
    expect(toast.show).toHaveBeenCalledWith(expect.objectContaining({ title: strings.accountDeletedNamed(kaspi.name), action: expect.objectContaining({ label: strings.undo }) }))
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it('deletes after the toast time and refreshes', async () => {
    const { result, onDeleted } = setup()
    act(() => result.current.remove(kaspi))

    await act(() => vi.advanceTimersByTimeAsync(TOAST_DURATION_MS))

    expect(deleteAccount).toHaveBeenCalledWith(GROUP_ID, kaspi.id)
    expect(onDeleted).toHaveBeenCalledTimes(1)
  })

  it('brings the account back and never calls the API when undone', async () => {
    const { result } = setup()
    act(() => result.current.remove(kaspi))
    const undo = toast.show.mock.calls[0][0].action.onClick

    act(() => undo())
    await act(() => vi.advanceTimersByTimeAsync(TOAST_DURATION_MS * 2))

    expect(result.current.hiddenIds).toEqual([])
    expect(deleteAccount).not.toHaveBeenCalled()
    expect(toast.hide).toHaveBeenCalled()
  })

  it('sends a pending delete right away on unmount', () => {
    const { result, unmount } = setup()
    act(() => result.current.remove(kaspi))

    unmount()

    expect(deleteAccount).toHaveBeenCalledWith(GROUP_ID, kaspi.id)
  })

  it('restores the account and reports when the delete fails', async () => {
    vi.mocked(deleteAccount).mockRejectedValue(new Error('boom'))
    const { result, onDeleted } = setup()
    act(() => result.current.remove(kaspi))

    await act(() => vi.advanceTimersByTimeAsync(TOAST_DURATION_MS))

    expect(result.current.hiddenIds).toEqual([])
    expect(onDeleted).not.toHaveBeenCalled()
    expect(toast.show).toHaveBeenLastCalledWith({ tone: 'error', title: strings.deleteFailed })
  })
})

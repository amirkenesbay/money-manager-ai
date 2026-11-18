import { act, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { RefreshEpoch } from './refreshEpoch'
import { useAsync } from './useAsync'

function Reader({ load }: { load: (signal: AbortSignal) => Promise<string> }) {
  const { state } = useAsync(load)
  return <p>{state.status === 'ready' ? state.data : state.status}</p>
}

function Host({ load }: { load: (signal: AbortSignal) => Promise<string> }) {
  const [epoch, setEpoch] = useState(0)
  return (
    <RefreshEpoch.Provider value={epoch}>
      <button type="button" onClick={() => setEpoch(epoch + 1)}>refresh</button>
      <Reader load={load} />
    </RefreshEpoch.Provider>
  )
}

describe('useAsync', () => {
  it('keeps showing old data while a refresh loads, then shows the new data', async () => {
    let resolve: (value: string) => void = () => undefined
    const load = vi.fn().mockResolvedValueOnce('old').mockImplementationOnce(() => new Promise<string>((done) => { resolve = done }))
    render(<Host load={load} />)
    expect(await screen.findByText('old')).toBeInTheDocument()

    act(() => screen.getByRole('button', { name: 'refresh' }).click())
    expect(screen.getByText('old')).toBeInTheDocument()

    await act(async () => resolve('new'))
    expect(screen.getByText('new')).toBeInTheDocument()
  })

  it('keeps old data when a refresh fails', async () => {
    const load = vi.fn().mockResolvedValueOnce('old').mockRejectedValueOnce(new Error('offline'))
    render(<Host load={load} />)
    expect(await screen.findByText('old')).toBeInTheDocument()

    await act(async () => screen.getByRole('button', { name: 'refresh' }).click())
    expect(screen.getByText('old')).toBeInTheDocument()
  })
})

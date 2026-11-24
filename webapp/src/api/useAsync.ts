import { useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { serverErrorCode, serverMessage } from './client'
import { RefreshEpoch } from './refreshEpoch'
import type { ApiErrorCode } from './types'

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string | null; code: ApiErrorCode | null }
  | { status: 'ready'; data: T }

type SettledState<T> = Exclude<AsyncState<T>, { status: 'loading' }>

interface Request {
  load: unknown
  attempt: number
  epoch: number
}

const cache = new Map<string, unknown>()

export const clearAsyncCache = (): void => cache.clear()

export const rememberAsync = (cacheKey: string, data: unknown): void => {
  cache.set(cacheKey, data)
}

const isRefreshOf = (previous: Request, next: Request): boolean =>
  previous.load === next.load && previous.attempt === next.attempt && previous.epoch !== next.epoch

export function useAsync<T>(load: (signal: AbortSignal) => Promise<T>, cacheKey?: string): { state: AsyncState<T>; reload: () => void } {
  const [attempt, setAttempt] = useState(0)
  const epoch = useContext(RefreshEpoch)
  const request = useMemo(() => ({ load, attempt, epoch }), [load, attempt, epoch])
  const [settled, setSettled] = useState<{ request: typeof request; state: SettledState<T> } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    request.load(controller.signal)
      .then((data) => {
        if (cacheKey !== undefined) cache.set(cacheKey, data)
        setSettled({ request, state: { status: 'ready', data } })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setSettled((previous) => {
          if (previous && isRefreshOf(previous.request, request) && previous.state.status === 'ready') return { request, state: previous.state }
          if (cacheKey !== undefined && cache.has(cacheKey)) return { request, state: { status: 'ready', data: cache.get(cacheKey) as T } }
          return { request, state: { status: 'error', message: serverMessage(error), code: serverErrorCode(error) } }
        })
      })
    return () => controller.abort()
  }, [request, cacheKey])

  const reload = useCallback(() => setAttempt((value) => value + 1), [])
  const shown = settled !== null && (settled.request === request || (isRefreshOf(settled.request, request) && settled.state.status === 'ready'))
  const remembered = useMemo((): AsyncState<T> | null => (
    !shown && cacheKey !== undefined && cache.has(cacheKey) ? { status: 'ready', data: cache.get(cacheKey) as T } : null
  ), [shown, cacheKey])
  const state: AsyncState<T> = shown ? settled.state : remembered ?? { status: 'loading' }
  return { state, reload }
}

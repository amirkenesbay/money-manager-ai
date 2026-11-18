import { useEffect, useRef } from 'react'

const VISIBLE = 'visible'

export function useRefreshOnReturn(onReturn: () => void) {
  const latest = useRef(onReturn)

  useEffect(() => {
    latest.current = onReturn
  })

  useEffect(() => {
    const handle = () => {
      if (document.visibilityState === VISIBLE) latest.current()
    }
    document.addEventListener('visibilitychange', handle)
    return () => document.removeEventListener('visibilitychange', handle)
  }, [])
}

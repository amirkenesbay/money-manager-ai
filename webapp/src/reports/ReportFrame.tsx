import type { ReactNode } from 'react'
import type { AsyncState } from '../api/useAsync'
import { LoadError } from '../ui/LoadError'
import { ReportSkeleton } from '../ui/Skeleton'

export function ReportFrame<T>({ report, children }: {
  report: { state: AsyncState<T>; reload: () => void }
  children: (data: T) => ReactNode
}) {
  const { state } = report
  if (state.status === 'loading') return <ReportSkeleton />
  if (state.status === 'ready') return children(state.data)
  return <LoadError message={state.message} onRetry={report.reload} />
}

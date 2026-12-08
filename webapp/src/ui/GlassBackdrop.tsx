import { cn } from './cn'

const BACKDROP = 'pointer-events-none fixed inset-0 -z-1 overflow-hidden'
const BLOB = 'absolute aspect-square rounded-full opacity-(--blob-opacity)'
const BLOBS = [
  cn(BLOB, '-top-6 left-[calc(-15%-72px)] w-[calc(70%+144px)] bg-[radial-gradient(closest-side,var(--blob-1)_45%,transparent)]'),
  cn(BLOB, 'top-14 right-[calc(-20%-72px)] w-[calc(62%+144px)] bg-[radial-gradient(closest-side,var(--blob-2)_45%,transparent)]'),
  cn(BLOB, 'top-86 left-[calc(25%-72px)] w-[calc(52%+144px)] bg-[radial-gradient(closest-side,var(--blob-3)_45%,transparent)] opacity-[calc(var(--blob-opacity)*0.7)]'),
]

export function GlassBackdrop() {
  return (
    <div className={BACKDROP} aria-hidden="true">
      {BLOBS.map((blob) => <span key={blob} className={blob} />)}
    </div>
  )
}

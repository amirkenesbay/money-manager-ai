import type { CSSProperties } from 'react'
import { cn } from '../ui/cn'
import { facesOf, type OwnerId, type Owners } from './owners'

const AVATAR = 'grid size-6 place-items-center rounded-full bg-[linear-gradient(150deg,color-mix(in_srgb,var(--t)_80%,#fff),var(--t))] text-[0.6875rem] font-bold text-white not-italic shadow-[0_0_0_1.5px_rgba(255,255,255,0.85),0_2px_6px_rgba(0,0,0,0.18)] [&+&]:-ml-[7px]'

export function OwnerAvatars({ owners, ownerIds, className = '' }: { owners: Owners | null; ownerIds: OwnerId[]; className?: string }) {
  if (!owners) return null
  const faces = facesOf(owners, ownerIds)
  if (faces.length === 0) return null
  return (
    <span className={cn('inline-flex flex-none', className)} aria-hidden="true">
      {faces.map((face) => <i key={face.key} className={AVATAR} style={{ '--t': face.tint } as CSSProperties}>{face.initial}</i>)}
    </span>
  )
}

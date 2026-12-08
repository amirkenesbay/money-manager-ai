import { cn } from '../ui/cn'

type GlowPlace = 'card' | 'carousel' | 'bank'

const ONE = 'pointer-events-none absolute animate-[acc-orbit_9s_ease-in-out_1] scale-130 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--t)_70%,#fff)_35%,transparent)] motion-reduce:animate-none'
const TWO = 'pointer-events-none absolute animate-[acc-orbit_11s_ease-in-out_1_reverse] scale-130 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--t)_60%,#000)_35%,transparent)] opacity-40 motion-reduce:animate-none'

const ONE_PLACE: Record<GlowPlace, string> = {
  card: '-top-[60px] -right-10 size-[180px] opacity-50',
  carousel: '-top-[60px] -right-10 size-[180px] opacity-55',
  bank: '-top-10 -right-[34px] size-[90px] opacity-50',
}

const TWO_PLACE: Record<GlowPlace, string> = {
  card: '-bottom-[70px] -left-[50px] size-[160px]',
  carousel: '-bottom-[70px] -left-[50px] size-[160px]',
  bank: '-bottom-11 -left-[30px] size-20',
}

export function AccountGlows({ place }: { place: GlowPlace }) {
  return (
    <>
      <span className={cn(ONE, ONE_PLACE[place])} aria-hidden="true" />
      <span className={cn(TWO, TWO_PLACE[place])} aria-hidden="true" />
    </>
  )
}

import { cn } from '../ui/cn'

type GlowPlace = 'card' | 'carousel' | 'bank'

const ONE = 'pointer-events-none absolute animate-[acc-orbit_9s_ease-in-out_infinite] rounded-full bg-[color-mix(in_srgb,var(--t)_70%,#fff)] motion-reduce:animate-none'
const TWO = 'pointer-events-none absolute animate-[acc-orbit_11s_ease-in-out_infinite_reverse] rounded-full bg-[color-mix(in_srgb,var(--t)_60%,#000)] opacity-40 motion-reduce:animate-none'

const ONE_PLACE: Record<GlowPlace, string> = {
  card: '-top-[60px] -right-10 size-[180px] opacity-50 blur-[26px]',
  carousel: '-top-[60px] -right-10 size-[180px] opacity-55 blur-[26px]',
  bank: '-top-10 -right-[34px] size-[90px] opacity-50 blur-[18px]',
}

const TWO_PLACE: Record<GlowPlace, string> = {
  card: '-bottom-[70px] -left-[50px] size-[160px] blur-[26px]',
  carousel: '-bottom-[70px] -left-[50px] size-[160px] blur-[26px]',
  bank: '-bottom-11 -left-[30px] size-20 blur-[18px]',
}

export function AccountGlows({ place }: { place: GlowPlace }) {
  return (
    <>
      <span className={cn(ONE, ONE_PLACE[place])} aria-hidden="true" />
      <span className={cn(TWO, TWO_PLACE[place])} aria-hidden="true" />
    </>
  )
}

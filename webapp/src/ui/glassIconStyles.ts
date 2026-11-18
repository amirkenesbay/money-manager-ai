export type GlassIconSize = 'sm' | 'md' | 'lg' | 'round'

export const GLASS_ICON = 'grid flex-none place-items-center rounded-[0.8125rem] bg-[color-mix(in_srgb,var(--t)_26%,var(--glass-fill-strong))] shadow-[inset_0_1px_0_var(--glass-rim),inset_0_0_0_1px_var(--glass-rim-soft),0_4px_12px_var(--glass-shade)]'

export const GLASS_ICON_SIZES: Record<GlassIconSize, string> = {
  sm: 'size-8.5 rounded-[0.6875rem] [&_svg]:size-[1.375rem]',
  md: 'size-10 [&_svg]:size-[1.625rem]',
  lg: 'size-10 [&_svg]:size-[1.625rem]',
  round: 'size-12 rounded-full [&_svg]:size-7',
}

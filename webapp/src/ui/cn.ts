import { type ClassValue, clsx } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const COLORS = [
  'bg', 'text', 'muted', 'line', 'accent', 'on-accent', 'accent-soft', 'negative', 'on-negative', 'warning', 'scrim', 'island', 'on-island',
  'glass', 'glass-strong', 'glass-accent', 'on-glass-accent',
  'tone-green', 'tone-amber', 'tone-blue', 'tone-red', 'tone-violet', 'tone-pink', 'tone-slate', 'tone-yellow', 'tone-teal',
]

const merge = extendTailwindMerge({
  extend: {
    theme: {
      color: COLORS,
      text: ['xs', 'sm', 'md', 'lg', 'input', 'title', 'amount-hero'],
      'font-weight': ['body', 'label', 'action', 'heading', 'hero'],
      radius: ['row', 'card', 'pill'],
      spacing: ['gutter', 'touch', 'button'],
      shadow: ['glass', 'glass-sm', 'glass-well', 'glass-accent'],
    },
  },
})

export const cn = (...classes: ClassValue[]): string => merge(clsx(classes))

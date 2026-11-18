import { useEffect, useState } from 'react'
import { strings } from '../strings'
import { prefersLessMotion } from '../ui/motion'
import type { HintItem } from './hintItems'
import { cn } from '../ui/cn'

const HINT_TEXT = 'border-0 bg-transparent px-2 text-[1.0625rem] font-label text-text'
const FADING = '[transform:translateY(0.375rem)] opacity-0'

const ROTATE_MS = 3000
const FADE_MS = 350

export function RotatingHint({ items, onAsk }: { items: HintItem[]; onAsk: (question: string) => void }) {
  const [index, setIndex] = useState(0)
  const [fading, setFading] = useState(false)

  useEffect(() => {
    if (items.length < 2) return undefined
    const next = () => setIndex((value) => (value + 1) % items.length)
    let fadeTimer: ReturnType<typeof setTimeout> | undefined
    const timer = setInterval(() => {
      if (prefersLessMotion()) {
        next()
        return
      }
      setFading(true)
      fadeTimer = setTimeout(() => {
        next()
        setFading(false)
      }, FADE_MS)
    }, ROTATE_MS)
    return () => {
      clearInterval(timer)
      clearTimeout(fadeTimer)
    }
  }, [items.length])

  const item = items[index % items.length]
  if (!item) return null
  const fadeClass = fading && FADING
  return (
    <div className="flex min-h-18 flex-col items-center gap-1.5 text-center">
      <span className="text-xs font-label text-muted">{item.kind === 'say' ? strings.hintSay : strings.hintAsk}</span>
      {item.kind === 'ask'
        ? <button type="button" className={cn(HINT_TEXT, 'pressable min-h-touch text-accent', fadeClass)} onClick={() => onAsk(item.text)}>{strings.quoted(item.text)}</button>
        : <span className={cn(HINT_TEXT, '[transition:opacity_350ms_ease,transform_350ms_ease]', fadeClass)}>{item.text}</span>}
      {items.length > 1 && (
        <span className="flex gap-[0.3125rem]" aria-hidden="true">
          {items.map((candidate, position) => <i key={candidate.text} className={cn('size-[0.3125rem] rounded-full bg-line', position === index % items.length && 'bg-accent')} />)}
        </span>
      )}
    </div>
  )
}

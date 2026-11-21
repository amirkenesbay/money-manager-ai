import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { strings } from '../strings'
import { useBackButton } from '../telegram/useBackButton'
import { cn } from '../ui/cn'
import { ChevronLeftIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { prefersLessMotion } from '../ui/motion'
import { ORB_GRADIENT } from './voiceStyles'

const ORB = cn(ORB_GRADIENT, 'shrink-0 rounded-full shadow-glass')
const BUBBLE = 'min-w-0 px-4 py-3'
export const AI_BUBBLE_SHAPE = 'glass rounded-[22px_22px_22px_6px]'
const AI_BUBBLE = cn(BUBBLE, AI_BUBBLE_SHAPE)
const MY_BUBBLE = cn(BUBBLE, 'max-w-[85%] origin-bottom-right self-end rounded-[22px_22px_6px_22px] bg-glass-accent text-on-glass-accent shadow-glass-accent break-words')
const BACK_BUTTON = 'glass inline-flex size-touch shrink-0 items-center justify-center rounded-full p-0 text-text'
const MY_MESSAGE_ENTER = { scale: 0.8, opacity: 0 }
const TYPING_DOT = 'size-2 rounded-full bg-muted opacity-35 animate-[typing-dot_1.2s_ease-in-out_infinite] motion-reduce:animate-none'
const TYPING_DELAYS = ['[animation-delay:0s]', '[animation-delay:0.15s]', '[animation-delay:0.3s]']

export function Orb({ className }: { className: string }) {
  return <span className={cn(ORB, className)} aria-hidden="true" />
}

export function ChatHeader({ onBack }: { onBack: () => void }) {
  const telegramBack = useBackButton(onBack)
  return (
    <header className="flex items-center gap-3">
      {!telegramBack && (
        <button type="button" className={BACK_BUTTON} aria-label={strings.back} onClick={onBack}><ChevronLeftIcon /></button>
      )}
      <Orb className="size-7.5" />
      <h1 className="m-0 text-md font-heading">{strings.assistantTitle}</h1>
    </header>
  )
}

export function AiMessage({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-end gap-2.5">
      <Orb className="size-7.5" />
      <div className={AI_BUBBLE}>{children}</div>
    </div>
  )
}

export function MyMessage({ children }: { children: ReactNode }) {
  return (
    <motion.div
      className={MY_BUBBLE}
      initial={prefersLessMotion() ? false : MY_MESSAGE_ENTER}
      animate={{ scale: 1, opacity: 1 }}
      transition={LIQUID_SPRING}
    >
      {children}
    </motion.div>
  )
}

export function TypingDots() {
  return (
    <span className="flex h-6 items-center gap-1.5" role="status" aria-label={strings.aiTyping}>
      {TYPING_DELAYS.map((delay) => <i key={delay} className={cn(TYPING_DOT, delay)} />)}
    </span>
  )
}

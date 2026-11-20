import type { AnswerBar, AnswerCard, AnswerLink, Currency } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { MicIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { Chip } from '../ui/Chip'
import { cn } from '../ui/cn'
import { CARD } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { useEffect } from 'react'
import { playHaptic } from '../telegram/haptics'

const ANSWER_CARD = cn(CARD, '*:animate-[appear_0.35s_ease_both] [&>:nth-child(2)]:animate-[appear_0.35s_ease_0.12s_both] [&>:nth-child(3)]:animate-[appear_0.35s_ease_0.24s_both] [&>:nth-child(4)]:animate-[appear_0.35s_ease_0.36s_both] [&>:nth-child(n+5)]:animate-[appear_0.35s_ease_0.48s_both]')
const ANSWER_LIST = 'm-0 mt-1 flex list-none flex-col gap-2.5 p-0'

const FULL_PERCENT = 100

export function AnswerView({ card, currency, language, onAsk, onRecord, onOpenLink, onClose }: {
  card: AnswerCard
  currency: Currency
  language: string
  onAsk: (question: string) => void
  onRecord: () => void
  onOpenLink: (link: AnswerLink) => void
  onClose: () => void
}) {
  const link = card.link
  useEffect(() => playHaptic('answer'), [card])
  return (
    <>
      <ScreenHeader title={strings.answerTitle} onBack={onClose} />
      <article className={ANSWER_CARD} aria-live="polite">
        <h2 className="m-0 text-lg">{card.title}</h2>
        {card.headline && <p className={cn(AMOUNT, 'm-0 text-amount-hero')}>{card.headline}</p>}
        {card.lines.map((line) => <p key={line} className={cn('m-0 text-md', card.understood ? 'text-muted' : 'text-text')}>{line}</p>)}
        {card.bars.length > 0 && <AnswerBars bars={card.bars} currency={currency} language={language} />}
        {card.rows.length > 0 && (
          <ul className={ANSWER_LIST}>
            {card.rows.map((row) => (
              <li key={`${row.label}-${row.value}`} className="grid grid-cols-[1.5rem_1fr_auto] items-baseline gap-x-2 text-md">
                <span aria-hidden="true">{row.icon}</span>
                <span>{row.label}</span>
                <span className="font-num font-label">{row.value}</span>
                {row.note && <span className={cn(CAPTION, 'col-[2/-1]')}>{row.note}</span>}
              </li>
            ))}
          </ul>
        )}
      </article>
      {card.followUps.length > 0 && (
        <section className="my-4 flex animate-[appear_0.35s_ease_0.6s_both] flex-wrap gap-2" aria-label={strings.answerFollowUps}>
          {card.followUps.map((question) => (
            <Chip key={question} className="text-left text-sm text-accent" onClick={() => onAsk(question)}>{question}</Chip>
          ))}
        </section>
      )}
      <div className="mt-auto flex flex-col gap-3">
        {link && <Button variant="secondary" onClick={() => onOpenLink(link)}>{strings.answerLinks[link.screen]}</Button>}
        <Button onClick={onRecord}><MicIcon />{strings.askAgain}</Button>
      </div>
    </>
  )
}

function AnswerBars({ bars, currency, language }: { bars: AnswerBar[]; currency: Currency; language: string }) {
  const max = Math.max(...bars.map((bar) => Number(bar.value)), 0)
  return (
    <ul className={ANSWER_LIST}>
      {bars.map((bar) => (
        <li key={bar.label} className={cn('grid grid-cols-[4.5rem_1fr_auto] items-center gap-2 text-sm text-muted', bar.current && 'font-action text-text')}>
          <span>{bar.label}</span>
          <span className="h-2 overflow-hidden rounded-pill shadow-glass-well" aria-hidden="true">
            <span className={cn('block h-full rounded-[inherit] bg-accent-soft', bar.current && 'bg-accent')} style={{ width: `${max > 0 ? (Number(bar.value) / max) * FULL_PERCENT : 0}%` }} />
          </span>
          <span className="font-num">{formatMoney(bar.value, currency, language)}</span>
        </li>
      ))}
    </ul>
  )
}

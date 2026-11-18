import { useState } from 'react'
import type { Currency, Member } from '../api/types'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { MemberFace } from './MemberFace'
import { impactOf, impactText, memberName, type Share } from './share'
import { Chip } from '../ui/Chip'
import { FIELD_MESSAGE } from '../ui/fieldStyles'
import { CAPTION, SHEET_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'

const PAIR = 2

export function SplitField({ members, userId, amount, currency, language, share, onChange }: {
  members: Member[]
  userId: number
  amount: number | null
  currency: Currency
  language: string
  share: Share
  onChange: (share: Share) => void
}) {
  const [open, setOpen] = useState(false)
  const label = shareLabel(members, userId, share)
  return (
    <>
      <Chip className="gap-[0.4rem]" aria-label={`${strings.paidForLabel}: ${label}`} onClick={() => setOpen(true)}>
        <MemberFaces members={members} userId={userId} ids={share.participantIds} />
        <span>{label}</span>
      </Chip>
      {open && (
        <SplitSheet members={members} userId={userId} amount={amount} currency={currency} language={language} share={share} onChange={onChange} onClose={() => setOpen(false)} />
      )}
    </>
  )
}

function SplitSheet({ members, userId, amount, currency, language, share, onChange, onClose }: {
  members: Member[]
  userId: number
  amount: number | null
  currency: Currency
  language: string
  share: Share
  onChange: (share: Share) => void
  onClose: () => void
}) {
  const [draft, setDraft] = useState(share)
  const nameOf = (id: number) => memberName(members, userId, id)
  const toggle = (id: number) => {
    const people = draft.participantIds.includes(id) ? draft.participantIds.filter((other) => other !== id) : [...draft.participantIds, id]
    setDraft({ ...draft, participantIds: people })
  }
  const nextPayer = () => {
    const index = members.findIndex((member) => member.userId === draft.payerId)
    setDraft({ ...draft, payerId: members[(index + 1) % members.length].userId })
  }
  const empty = draft.participantIds.length === 0
  return (
    <Sheet label={strings.paidForLabel} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.paidForLabel}</h2>
      <div className="flex flex-wrap gap-5">
        {members.map((member) => (
          <button
            key={member.userId}
            type="button"
            className="group flex flex-col items-center gap-[0.4rem] border-0 bg-transparent p-0 text-sm text-muted aria-pressed:text-text"
            aria-pressed={draft.participantIds.includes(member.userId)}
            onClick={() => toggle(member.userId)}
          >
            <MemberFace name={nameOf(member.userId)} size="large" className="opacity-35 [transition:opacity_var(--press)] group-aria-pressed:opacity-100 group-aria-pressed:shadow-[0_0_0_3px_var(--bg),0_0_0_5px_var(--accent)]" />
            <span>{nameOf(member.userId)}</span>
          </button>
        ))}
      </div>
      <p className="m-0 text-lg">
        {strings.paidByLabel}{' '}
        <button type="button" className="rounded-[0.6rem] border-0 bg-(--tint) px-[0.6rem] py-[0.15rem] font-label text-text" aria-label={`${strings.paidByLabel}: ${nameOf(draft.payerId)}`} onClick={nextPayer}>{nameOf(draft.payerId)}</button>
      </p>
      {empty
        ? <p className={cn('text-negative', FIELD_MESSAGE)} role="alert">{strings.pickSomeone}</p>
        : amount !== null && <p className={cn(CAPTION, 'm-0')} role="status">{outcomeOf(amount, draft, userId, currency, language)}</p>}
      <Button disabled={empty} onClick={() => { onChange(draft); onClose() }}>{strings.done}</Button>
    </Sheet>
  )
}

function MemberFaces({ members, userId, ids }: { members: Member[]; userId: number; ids: number[] }) {
  return (
    <span className="inline-flex" aria-hidden="true">
      {ids.map((id) => <MemberFace key={id} name={memberName(members, userId, id)} />)}
    </span>
  )
}

function shareLabel(members: Member[], userId: number, share: Share): string {
  const people = share.participantIds
  if (people.length === members.length) return members.length === PAIR ? strings.splitHalf : strings.splitEveryone
  if (people.length === 1 && people[0] === userId) return strings.forMyself
  if (people.length === 1) return strings.splitFor(memberName(members, userId, people[0]))
  return people.map((id) => memberName(members, userId, id)).join(', ')
}

function outcomeOf(amount: number, share: Share, userId: number, currency: Currency, language: string): string {
  const impact = impactOf(amount, share, userId)
  const onlyPayer = share.participantIds.length === 1 && share.participantIds[0] === share.payerId
  return impact.kind === 'none' && onlyPayer ? strings.shareSelf : impactText(impact, currency, language)
}

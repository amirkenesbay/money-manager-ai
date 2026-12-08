import { useEffect, useState } from 'react'
import type { RepeatOutcome } from '../recurring/repeatOperation'
import type { AnswerLink, Group, Me, Operation, VoiceTransfer } from '../api/types'
import { LoanConfirm } from '../debts/LoanConfirm'
import { AnswerView } from '../ask/AnswerView'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import type { ToastMessage } from '../ui/Toast'
import { isFlagStored, storeFlag } from '../ui/storedFlag'
import { ComposeScreen } from './ComposeScreen'
import { VoiceConfirm } from './VoiceConfirm'
import { RecordingScreen } from './RecordingScreen'
import { ThinkingScreen } from './ThinkingScreen'
import { PROBLEM_ICON, ProblemScreen, VoiceProblem } from './VoiceProblem'
import type { Phase, Problem, VoiceRequest } from './voicePhase'
import { HINT, SHEET_TITLE } from '../ui/textStyles'

const EXPLAINED_KEY = 'voice.microphoneExplained'
export type VoiceStart = { kind: 'record' } | { kind: 'question'; text: string } | { kind: 'compose' }

export function VoiceFlow({ me, group, start = { kind: 'record' }, onClose, onManual, onSaved, onLoanSaved, onTransfer, onOpenLink }: {
  me: Me
  group: Group
  start?: VoiceStart
  onClose: () => void
  onManual: () => void
  onSaved: (operations: Operation[], repeat?: RepeatOutcome) => void
  onLoanSaved: (toast: ToastMessage) => void
  onTransfer: (transfer: VoiceTransfer) => void
  onOpenLink: (link: AnswerLink) => void
}) {
  const [phase, setPhase] = useState<Phase>(() => initialPhase(start))
  const problem = (kind: Problem, retry: VoiceRequest | null = null, message: string | null = null) => setPhase({ kind: 'problem', problem: kind, retry, message })
  const [typedText, setTypedText] = useState<string | null>(null)
  const record = () => {
    setTypedText(null)
    setPhase({ kind: 'recording' })
  }
  const send = (text: string) => {
    setTypedText(text)
    setPhase({ kind: 'typed', text })
  }
  const again = typedText !== null ? () => setPhase({ kind: 'compose', text: typedText }) : record
  const againLabel = typedText !== null ? strings.edit : strings.sayAgain
  const ask = (text: string) => setPhase({ kind: 'asking', text })

  switch (phase.kind) {
    case 'ask':
      return (
        <Sheet label={strings.voiceAskTitle} onClose={onClose}>
          <h2 className={SHEET_TITLE}>{strings.voiceAskTitle}</h2>
          <p className={HINT}>{strings.voiceAskBody}</p>
          <Button onClick={() => { storeFlag(EXPLAINED_KEY); record() }}>{strings.voiceAskAllow}</Button>
          <Button variant="secondary" onClick={onClose}>{strings.voiceAskLater}</Button>
        </Sheet>
      )
    case 'compose':
      return <ComposeScreen groupId={group.id} initialText={phase.text} onSend={send} onAsk={ask} onRecord={record} onCancel={onClose} />
    case 'recording':
      return (
        <RecordingScreen
          groupId={group.id}
          onAsk={ask}
          onRecorded={(wav) => setPhase({ kind: 'processing', wav })}
          onPaused={(wav) => setPhase({ kind: 'paused', wav })}
          onSilence={() => problem('silence')}
          onMicrophoneError={(error) => problem(error)}
          onCancel={onClose}
        />
      )
    case 'paused':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.pausedTitle} body={strings.pausedBody} onBack={onClose}>
          <Button onClick={() => setPhase({ kind: 'processing', wav: phase.wav })}>{strings.sendRecording}</Button>
          <Button variant="secondary" onClick={onClose}>{strings.discardRecording}</Button>
        </ProblemScreen>
      )
    case 'processing':
    case 'asking':
    case 'typed':
      return (
        <ThinkingScreen
          groupId={group.id}
          request={phase}
          onDone={(next) => (next === null ? problem('notUnderstood') : setPhase(next))}
          onFailed={(kind, message) => problem(kind, phase, message)}
          onCancel={onClose}
        />
      )
    case 'transfer':
      return <TransferHandoff transfer={phase.transfer} onOpen={onTransfer} />
    case 'loan':
      return <LoanConfirm group={group} language={me.language} loan={phase.loan} onSayAgain={again} againLabel={againLabel} onClose={onClose} onSaved={onLoanSaved} />
    case 'answer':
      return (
        <AnswerView
          card={phase.card}
          currency={group.currency}
          language={me.language}
          onAsk={ask}
          onRecord={record}
          onOpenLink={onOpenLink}
          onClose={onClose}
        />
      )
    case 'confirm':
      return <VoiceConfirm group={group} userId={me.userId} language={me.language} initialDrafts={phase.drafts} onSayAgain={again} againLabel={againLabel} onClose={onClose} onSaved={onSaved} />
    default:
      return (
        <VoiceProblem
          problem={phase.problem}
          message={phase.message}
          subscribeUrl={me.subscription.tier === 'PAID' ? null : me.subscription.subscribeUrl}
          onRecord={again}
          againLabel={againLabel}
          onResend={phase.retry ? () => setPhase(phase.retry as VoiceRequest) : undefined}
          onManual={onManual}
          onClose={onClose}
        />
      )
  }
}

function initialPhase(start: VoiceStart): Phase {
  if (start.kind === 'question') return { kind: 'asking', text: start.text }
  if (start.kind === 'compose') return { kind: 'compose', text: '' }
  return isFlagStored(EXPLAINED_KEY) ? { kind: 'recording' } : { kind: 'ask' }
}

function TransferHandoff({ transfer, onOpen }: { transfer: VoiceTransfer; onOpen: (transfer: VoiceTransfer) => void }) {
  useEffect(() => {
    onOpen(transfer)
  }, [transfer, onOpen])
  return null
}

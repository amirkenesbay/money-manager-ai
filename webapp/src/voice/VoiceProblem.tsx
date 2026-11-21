import { type ReactNode } from 'react'
import { strings } from '../strings'
import { openExternalLink } from '../telegram/telegramEnv'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { StateView } from '../ui/StateView'
import { CHIP } from '../ui/chipStyles'
import type { Problem } from './voicePhase'

export const PROBLEM_ICON = '🎙️'

export function VoiceProblem({ problem, message, subscribeUrl, onRecord, againLabel = strings.sayAgain, onResend, onManual, onClose }: {
  problem: Problem
  message: string | null
  subscribeUrl: string | null
  onRecord: () => void
  againLabel?: string
  onResend?: () => void
  onManual: () => void
  onClose: () => void
}) {
  const manual = <Button variant="secondary" onClick={onManual}>{strings.manualEntryLabel}</Button>
  switch (problem) {
    case 'denied':
    case 'unsupported':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.micDeniedTitle} body={problem === 'denied' ? strings.micDeniedBody : strings.micUnsupportedBody} onBack={onClose}>
          {problem === 'denied' && <ol className="m-0 flex flex-col gap-2 pl-5 text-left text-sm">{strings.micDeniedSteps.map((step) => <li key={step}>{step}</li>)}</ol>}
          {problem === 'denied' && <Button onClick={onRecord}>{strings.retry}</Button>}
          {manual}
        </ProblemScreen>
      )
    case 'silence':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.silenceTitle} body={strings.silenceBody} onBack={onClose}>
          <Button onClick={onRecord}>{strings.recordAgain}</Button>
          <Button variant="secondary" onClick={onClose}>{strings.cancel}</Button>
        </ProblemScreen>
      )
    case 'notUnderstood':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.notUnderstoodTitle} body={strings.notUnderstoodBody} onBack={onClose}>
          <ul className="m-0 flex list-none flex-wrap justify-center gap-2 p-0">{strings.voiceExamples.map((example) => <li key={example} className={CHIP}>{example}</li>)}</ul>
          <Button onClick={onRecord}>{againLabel}</Button>
          {manual}
        </ProblemScreen>
      )
    case 'aiLimit':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.aiLimitTitle} body={message ?? strings.aiBusyBody} onBack={onClose}>
          <Button onClick={onManual}>{strings.manualEntryLabel}</Button>
          {subscribeUrl && <Button variant="secondary" onClick={() => openExternalLink(subscribeUrl)}>{strings.learnPremium}</Button>}
        </ProblemScreen>
      )
    case 'aiBusy':
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.aiBusyTitle} body={strings.aiBusyBody} onBack={onClose}>
          <Button onClick={onManual}>{strings.manualEntryLabel}</Button>
          {onResend && <Button variant="secondary" onClick={onResend}>{strings.sendAgain}</Button>}
        </ProblemScreen>
      )
    default:
      return (
        <ProblemScreen icon={PROBLEM_ICON} title={strings.voiceFailedTitle} body={message ?? strings.voiceFailedBody} onBack={onClose}>
          {onResend && <Button onClick={onResend}>{strings.sendAgain}</Button>}
          <Button variant="secondary" onClick={onRecord}>{strings.recordAgain}</Button>
        </ProblemScreen>
      )
  }
}

export function ProblemScreen({ icon, title, body, onBack, children }: {
  icon: string
  title: string
  body: string
  onBack: () => void
  children: ReactNode
}) {
  return (
    <>
      <ScreenHeader title={strings.recordVoice} onBack={onBack} />
      <StateView icon={icon} title={title} body={body} tone="alert">{children}</StateView>
    </>
  )
}

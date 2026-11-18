import { useEffect, useRef } from 'react'
import { serverMessage } from '../api/client'
import { askQuestion } from '../ask/askApi'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { ThinkingDots } from '../ui/ThinkingDots'
import { TypedText } from '../ui/TypedText'
import { ScreenHeader } from '../ui/ScreenHeader'
import { parseVoice } from './voiceApi'
import { type Phase, type Problem, problemOf, type VoiceRequest, voiceOutcome } from './voicePhase'
import { HINT } from '../ui/textStyles'
import { cn } from '../ui/cn'

export function ThinkingScreen({ groupId, request, onDone, onFailed, onCancel }: {
  groupId: string
  request: VoiceRequest
  onDone: (next: Phase | null) => void
  onFailed: (problem: Problem, message: string | null) => void
  onCancel: () => void
}) {
  const callbacks = useRef({ onDone, onFailed })

  useEffect(() => {
    callbacks.current = { onDone, onFailed }
  })

  const inFlight = useRef<InFlight | null>(null)

  useEffect(() => {
    const flight = inFlight.current?.request === request ? inFlight.current : send(groupId, request)
    inFlight.current = flight
    clearTimeout(flight.abortTimer)
    let attached = true
    flight.pending
      .then((next) => attached && callbacks.current.onDone(next))
      .catch((error: unknown) => {
        if (!attached || flight.controller.signal.aborted) return
        notifyOutcome('error')
        callbacks.current.onFailed(problemOf(error), serverMessage(error))
      })
    return () => {
      attached = false
      flight.abortTimer = setTimeout(() => flight.controller.abort())
    }
  }, [groupId, request])

  const asking = request.kind === 'asking'
  return (
    <>
      <ScreenHeader title={asking ? strings.askingTitle : strings.processingTitle} onBack={onCancel} />
      <section className="flex grow flex-col items-center justify-center gap-6 py-4" aria-busy="true">
        {asking && <p className={cn(HINT, 'text-center')}><TypedText text={strings.quoted(request.text)} /></p>}
        <ThinkingDots stages={asking ? strings.askingStages : strings.processingStages} />
      </section>
      <Button variant="secondary" onClick={onCancel}>{strings.cancel}</Button>
    </>
  )
}

interface InFlight {
  request: VoiceRequest
  controller: AbortController
  pending: Promise<Phase | null>
  abortTimer?: ReturnType<typeof setTimeout>
}

function send(groupId: string, request: VoiceRequest): InFlight {
  const controller = new AbortController()
  const pending = request.kind === 'processing'
    ? parseVoice(groupId, request.wav, controller.signal).then(voiceOutcome)
    : askQuestion(groupId, request.text, controller.signal).then((card): Phase => ({ kind: 'answer', card }))
  return { request, controller, pending }
}

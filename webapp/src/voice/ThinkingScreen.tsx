import { useEffect, useRef } from 'react'
import { serverMessage } from '../api/client'
import { askQuestion } from '../ask/askApi'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { ThinkingDots } from '../ui/ThinkingDots'
import { ScreenHeader } from '../ui/ScreenHeader'
import { parseVoice, parseVoiceText } from './voiceApi'
import { type Phase, type Problem, problemOf, type VoiceRequest, voiceOutcome } from './voicePhase'
import { AiMessage, ChatHeader, MyMessage, TypingDots } from './ChatParts'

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

  if (request.kind !== 'processing') return <ChatThinking text={request.text} onCancel={onCancel} />
  return (
    <>
      <ScreenHeader title={strings.processingTitle} onBack={onCancel} />
      <section className="flex grow flex-col items-center justify-center gap-6 py-4" aria-busy="true">
        <ThinkingDots stages={strings.processingStages} />
      </section>
      <Button variant="secondary" onClick={onCancel}>{strings.cancel}</Button>
    </>
  )
}

function ChatThinking({ text, onCancel }: { text: string; onCancel: () => void }) {
  return (
    <>
      <ChatHeader onBack={onCancel} />
      <AiMessage>{strings.askBarPlaceholder}</AiMessage>
      <MyMessage>{text}</MyMessage>
      <section aria-busy="true">
        <AiMessage><TypingDots /></AiMessage>
      </section>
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
  return { request, controller, pending: pendingOf(groupId, request, controller.signal) }
}

function pendingOf(groupId: string, request: VoiceRequest, signal: AbortSignal): Promise<Phase | null> {
  if (request.kind === 'processing') return parseVoice(groupId, request.wav, signal).then(voiceOutcome)
  if (request.kind === 'typed') return parseVoiceText(groupId, request.text, signal).then(voiceOutcome)
  return askQuestion(groupId, request.text, signal).then((card): Phase => ({ kind: 'answer', card }))
}

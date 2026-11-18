import { useEffect, useRef, useState } from 'react'
import { serverErrorCode } from '../api/client'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { MicIcon } from '../ui/icons'
import { microphoneErrorOf, type Recorder, startRecording } from '../voice/recorder'
import { parseVoiceAmount } from '../voice/voiceApi'
import { cn } from '../ui/cn'

const VOICE_BUTTON = 'glass pressable relative grid size-touch flex-none place-items-center rounded-full p-0 text-text [&>svg]:size-[22px]'
const VOICE_ACTIVE = 'bg-glass-accent text-on-glass-accent shadow-glass-accent'
const VOICE_STATE: Record<Listening, string> = {
  idle: '',
  starting: VOICE_ACTIVE,
  recording: `${VOICE_ACTIVE} after:absolute after:-inset-1 after:animate-[acc-voice-pulse_1.2s_ease-out_infinite] after:rounded-full after:border-2 after:border-accent after:content-[''] motion-reduce:after:animate-none`,
  working: 'opacity-60',
}

type Listening = 'idle' | 'starting' | 'recording' | 'working'

function problemOf(error: unknown): string {
  if (microphoneErrorOf(error) === 'denied') return strings.micDeniedTitle
  const code = serverErrorCode(error)
  if (code === 'AI_LIMIT_REACHED') return strings.aiLimitTitle
  if (code === 'AI_BUSY') return strings.aiBusyTitle
  return strings.voiceFailedTitle
}

export function VoiceAmountButton({ groupId, onAmount }: { groupId: string; onAmount: (amount: string) => void }) {
  const [listening, setListening] = useState<Listening>('idle')
  const [problem, setProblem] = useState<string | null>(null)
  const recorder = useRef<Recorder | null>(null)
  const request = useRef<AbortController | null>(null)

  useEffect(() => () => {
    recorder.current?.cancel()
    request.current?.abort()
  }, [])

  const finish = async () => {
    const active = recorder.current
    recorder.current = null
    if (!active) return
    const recording = active.stop()
    if (recording.kind === 'silence') {
      setListening('idle')
      setProblem(strings.silenceTitle)
      return
    }
    setListening('working')
    request.current = new AbortController()
    try {
      const { amount } = await parseVoiceAmount(groupId, recording.wav, request.current.signal)
      if (amount === null) setProblem(strings.accountVoiceNoAmount)
      else {
        notifyOutcome('success')
        onAmount(String(amount))
      }
    } catch (error) {
      if (!request.current.signal.aborted) setProblem(problemOf(error))
    } finally {
      setListening('idle')
    }
  }

  const start = async () => {
    setProblem(null)
    setListening('starting')
    try {
      recorder.current = await startRecording(() => void finish())
      setListening('recording')
    } catch (error) {
      setListening('idle')
      setProblem(problemOf(error))
    }
  }

  const busy = listening === 'starting' || listening === 'working'
  const label = listening === 'recording' ? strings.stopRecording : listening === 'idle' ? strings.accountVoiceAmount : strings.accountVoiceListening
  return (
    <span className="flex min-w-0 items-center gap-2">
      <button type="button" className={cn(VOICE_BUTTON, VOICE_STATE[listening])} aria-label={label} aria-busy={busy} disabled={busy}
        onClick={() => (listening === 'recording' ? void finish() : void start())}>
        <MicIcon />
      </button>
      {problem && <span className="truncate text-sm text-muted" role="alert">{problem}</span>}
    </span>
  )
}

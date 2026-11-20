import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { hintItems } from '../ask/hintItems'
import { RotatingHint } from '../ask/RotatingHint'
import { useAskSuggestions } from '../ask/useAskSuggestions'
import { strings } from '../strings'
import { playHaptic } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { prefersLessMotion } from '../ui/motion'
import { useConfirmClosing } from '../ui/useConfirmClosing'
import { microphoneErrorOf, microphoneSupported, type Recorder, startRecording } from './recorder'
import { cn } from '../ui/cn'
import { CAPTION } from '../ui/textStyles'

const RING = 'pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,color-mix(in_srgb,var(--accent)_55%,transparent)_30%,transparent_70%)] opacity-[calc(0.15+min(var(--voice-level,0),0.3)*2.5)] [transform:scale(calc(1+min(var(--voice-level,0),0.3)*var(--ring-reach)))] [transition:transform_120ms_linear,opacity_160ms_linear] group-data-waiting:opacity-0'

const BREATH = 'relative size-38 animate-[voice-breathe_2.4s_ease-in-out_infinite] rounded-full bg-[radial-gradient(circle_at_35%_30%,#5fd4c4,var(--accent)_55%,#004040)] shadow-glass [transform:scale(calc(1+var(--voice-level,0)*0.12))] [transition:transform_90ms_linear] group-data-waiting:animate-none group-data-waiting:opacity-35 motion-reduce:animate-none'

const MAX_RECORDING_SECONDS = 60

const WARNING_SECONDS = 10

const SECOND_MS = 1000

const LEVEL_PROPERTY = '--voice-level'

export function RecordingScreen({ groupId, onAsk, onRecorded, onPaused, onSilence, onMicrophoneError, onCancel }: {
  groupId: string
  onAsk: (question: string) => void
  onRecorded: (wav: Blob) => void
  onPaused: (wav: Blob) => void
  onSilence: () => void
  onMicrophoneError: (error: 'denied' | 'unsupported') => void
  onCancel: () => void
}) {
  const recorder = useRef<Recorder | null>(null)
  const [seconds, setSeconds] = useState(0)
  const [ready, setReady] = useState(false)
  const level = useCallback(() => recorder.current?.level() ?? 0, [])
  const suggestions = useAskSuggestions(groupId)
  const hints = useMemo(() => hintItems(strings.voiceExamples, suggestions?.questions ?? []), [suggestions])
  useConfirmClosing(true)

  const finish = useCallback((deliver: (wav: Blob) => void) => {
    const active = recorder.current
    if (!active) return
    recorder.current = null
    const recording = active.stop()
    playHaptic('recordStop')
    if (recording.kind === 'silence') onSilence()
    else deliver(recording.wav)
  }, [onSilence])

  const finishOnPause = useRef<() => void>(() => undefined)
  useEffect(() => {
    finishOnPause.current = () => finish(onRecorded)
  })

  useEffect(() => {
    let cancelled = false
    if (!microphoneSupported()) {
      onMicrophoneError('unsupported')
      return undefined
    }
    startRecording(() => finishOnPause.current())
      .then((started) => {
        if (cancelled) {
          started.cancel()
          return
        }
        recorder.current = started
        setReady(true)
        playHaptic('recordStart')
      })
      .catch((error: unknown) => {
        if (!cancelled) onMicrophoneError(microphoneErrorOf(error))
      })
    return () => {
      cancelled = true
      recorder.current?.cancel()
      recorder.current = null
    }
  }, [onMicrophoneError])

  useEffect(() => {
    if (!ready) return undefined
    const timer = setInterval(() => setSeconds((value) => value + 1), SECOND_MS)
    return () => clearInterval(timer)
  }, [ready])

  useEffect(() => {
    if (seconds >= MAX_RECORDING_SECONDS) finish(onRecorded)
  }, [seconds, finish, onRecorded])

  useEffect(() => {
    const pauseWhenHidden = () => {
      if (document.visibilityState === 'hidden') finish(onPaused)
    }
    document.addEventListener('visibilitychange', pauseWhenHidden)
    return () => document.removeEventListener('visibilitychange', pauseWhenHidden)
  }, [finish, onPaused])

  const left = MAX_RECORDING_SECONDS - seconds
  return (
    <>
      <ScreenHeader title={strings.recordVoice} onBack={onCancel} />
      <section className="flex grow flex-col items-center justify-center gap-6 py-4">
        <BreathingOrb level={level} waiting={!ready} />
        <p className="m-0 text-lg text-muted" role="status">{ready ? strings.recordingTitle : strings.microphoneStarting}</p>
        {ready && <p className={CAPTION}>{strings.recordingAutoStop}</p>}
        <RotatingHint items={hints} onAsk={onAsk} />
        {left <= WARNING_SECONDS && <p className={cn(CAPTION, 'text-negative')} role="timer">{strings.recordingEnds(left)}</p>}
        <button type="button" className="pressable flex size-16 items-center justify-center rounded-full border-0 bg-glass shadow-glass backdrop-glass press-well disabled:opacity-50" aria-label={strings.stopRecording} disabled={!ready} onClick={() => finish(onRecorded)}>
          <span className="size-5 rounded-[0.3125rem] bg-negative" aria-hidden="true" />
        </button>
      </section>
      <Button variant="secondary" onClick={onCancel}>{strings.cancel}</Button>
    </>
  )
}

function BreathingOrb({ level, waiting }: { level: () => number; waiting: boolean }) {
  const orb = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (prefersLessMotion()) return undefined
    let frame = 0
    const follow = () => {
      orb.current?.style.setProperty(LEVEL_PROPERTY, String(level()))
      frame = requestAnimationFrame(follow)
    }
    frame = requestAnimationFrame(follow)
    return () => cancelAnimationFrame(frame)
  }, [level])

  return (
    <span ref={orb} className="group relative grid size-38 place-items-center" data-waiting={waiting || undefined} aria-hidden="true">
      <i className={cn(RING, '[--ring-reach:1.5]')} />
      <i className={cn(RING, '[--ring-reach:2.6]')} />
      <i className={cn(RING, '[--ring-reach:3.8]')} />
      <span className={BREATH} />
    </span>
  )
}

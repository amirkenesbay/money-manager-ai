import { ApiRequestError, serverErrorCode } from '../api/client'
import type { AnswerCard, VoiceLoan, VoiceResult, VoiceTransfer } from '../api/types'
import { type Draft, toDrafts } from './drafts'

export type Problem = 'denied' | 'unsupported' | 'silence' | 'notUnderstood' | 'aiLimit' | 'aiBusy' | 'network'

export type VoiceRequest = { kind: 'processing'; wav: Blob } | { kind: 'asking'; text: string } | { kind: 'typed'; text: string }

export type Phase =
  | { kind: 'ask' }
  | { kind: 'compose'; text: string }
  | { kind: 'recording' }
  | { kind: 'paused'; wav: Blob }
  | VoiceRequest
  | { kind: 'confirm'; drafts: Draft[] }
  | { kind: 'answer'; card: AnswerCard }
  | { kind: 'loan'; loan: VoiceLoan }
  | { kind: 'transfer'; transfer: VoiceTransfer }
  | { kind: 'problem'; problem: Problem; retry: VoiceRequest | null; message: string | null }

export function voiceOutcome(result: VoiceResult): Phase | null {
  const drafts = toDrafts(result.operations)
  if (drafts.length > 0) return { kind: 'confirm', drafts }
  if (result.loan) return { kind: 'loan', loan: result.loan }
  if (result.transfer) return { kind: 'transfer', transfer: result.transfer }
  return result.answer ? { kind: 'answer', card: result.answer } : null
}

export function problemOf(error: unknown): Problem {
  const code = serverErrorCode(error)
  if (code === 'AI_LIMIT_REACHED') return 'aiLimit'
  if (code === 'AI_BUSY') return 'aiBusy'
  return error instanceof ApiRequestError && error.status !== null && code !== 'AI_UNAVAILABLE' && code !== 'INTERNAL_ERROR' ? 'notUnderstood' : 'network'
}

import { apiRequest } from '../api/client'
import type { VoiceResult } from '../api/types'
import { WAV_MIME_TYPE } from './wav'

export const parseVoice = (groupId: string, wav: Blob, signal?: AbortSignal): Promise<VoiceResult> =>
  apiRequest<VoiceResult>(`/groups/${groupId}/voice`, { method: 'POST', body: wav, headers: { 'Content-Type': WAV_MIME_TYPE } }, signal)

export const parseVoiceText = (groupId: string, text: string, signal?: AbortSignal): Promise<VoiceResult> =>
  apiRequest<VoiceResult>(`/groups/${groupId}/voice/text`, { method: 'POST', body: JSON.stringify({ text }) }, signal)

export const parseVoiceAmount = (groupId: string, wav: Blob, signal?: AbortSignal): Promise<{ amount: string | null }> =>
  apiRequest<{ amount: string | null }>(`/groups/${groupId}/voice/amount`, { method: 'POST', body: wav, headers: { 'Content-Type': WAV_MIME_TYPE } }, signal)

export type FeedbackType = 'IDEA' | 'BUG' | 'PRAISE'
export type AttachmentKind = 'photo' | 'video'
export type FeedbackProblem = 'unsupported' | 'tooMany' | 'tooBig' | 'tooLong'

export const FEEDBACK_TYPES: FeedbackType[] = ['IDEA', 'BUG', 'PRAISE']
export const MAX_FEEDBACK_TEXT = 2000
export const MAX_PHOTOS = 3
export const MAX_VIDEO_SECONDS = 30
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024
export const MAX_VIDEO_BYTES = 40 * 1024 * 1024

const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/quicktime']
const SECONDS_PER_MINUTE = 60
const SECOND_DIGITS = 2

export const attachmentKind = (file: File): AttachmentKind | null => {
  if (PHOTO_TYPES.includes(file.type)) return 'photo'
  return VIDEO_TYPES.includes(file.type) ? 'video' : null
}

const count = (kinds: AttachmentKind[], kind: AttachmentKind) => kinds.filter((existing) => existing === kind).length

export function canAttach(existing: AttachmentKind[], kind: AttachmentKind): boolean {
  if (kind === 'photo') return count(existing, 'video') === 0 && count(existing, 'photo') < MAX_PHOTOS
  return existing.length === 0
}

export function fileProblem(existing: AttachmentKind[], file: File, durationSeconds: number | null): FeedbackProblem | null {
  const kind = attachmentKind(file)
  if (kind === null) return 'unsupported'
  if (!canAttach(existing, kind)) return 'tooMany'
  if (file.size > (kind === 'photo' ? MAX_PHOTO_BYTES : MAX_VIDEO_BYTES)) return 'tooBig'
  if (kind === 'video' && (durationSeconds === null || durationSeconds > MAX_VIDEO_SECONDS)) return durationSeconds === null ? 'unsupported' : 'tooLong'
  return null
}

export const isEmptyFeedback = (text: string, attachments: number): boolean => text.trim() === '' && attachments === 0

export const formatDuration = (seconds: number): string => {
  const whole = Math.round(seconds)
  return `${Math.floor(whole / SECONDS_PER_MINUTE)}:${String(whole % SECONDS_PER_MINUTE).padStart(SECOND_DIGITS, '0')}`
}

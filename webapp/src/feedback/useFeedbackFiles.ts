import { useCallback, useEffect, useRef, useState } from 'react'
import { type AttachmentKind, type FeedbackProblem, attachmentKind, fileProblem } from './feedbackRules'
import { readVideoDuration } from './videoDuration'

export interface Attachment {
  id: number
  file: File
  kind: AttachmentKind
  previewUrl: string | null
  duration: number | null
}

export function useFeedbackFiles() {
  const [attachments, setAttachments] = useState<Attachment[]>([])
  const [problem, setProblem] = useState<FeedbackProblem | null>(null)
  const nextId = useRef(0)
  const latest = useRef(attachments)

  useEffect(() => {
    latest.current = attachments
  })

  useEffect(() => () => latest.current.forEach((attachment) => attachment.previewUrl && URL.revokeObjectURL(attachment.previewUrl)), [])

  const add = useCallback(async (files: File[]) => {
    setProblem(null)
    for (const file of files) {
      const kind = attachmentKind(file)
      const duration = kind === 'video' ? await readVideoDuration(file) : null
      const found = fileProblem(latest.current.map((attachment) => attachment.kind), file, duration)
      if (found !== null || kind === null) {
        setProblem(found)
        continue
      }
      const attachment: Attachment = { id: nextId.current++, file, kind, previewUrl: kind === 'photo' ? URL.createObjectURL(file) : null, duration }
      latest.current = [...latest.current, attachment]
      setAttachments(latest.current)
    }
  }, [])

  const remove = useCallback((id: number) => {
    setProblem(null)
    const removed = latest.current.find((attachment) => attachment.id === id)
    if (removed?.previewUrl) URL.revokeObjectURL(removed.previewUrl)
    latest.current = latest.current.filter((attachment) => attachment.id !== id)
    setAttachments(latest.current)
  }, [])

  return { attachments, problem, add, remove }
}

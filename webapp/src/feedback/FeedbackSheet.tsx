import { useState } from 'react'
import { motion } from 'motion/react'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { FIELD_INVALID } from '../ui/fieldStyles'
import { AttachIcon, CheckIcon, CloseIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { Segmented } from '../ui/Segmented'
import { Sheet } from '../ui/Sheet'
import { CAPTION, ERROR_TEXT, SHEET_TITLE } from '../ui/textStyles'
import { useSubmit } from '../ui/useSubmit'
import { sendFeedback } from './feedbackApi'
import { FEEDBACK_TYPES, type FeedbackType, MAX_FEEDBACK_TEXT, MAX_PHOTOS, canAttach, formatDuration, isEmptyFeedback } from './feedbackRules'
import { type Attachment, useFeedbackFiles } from './useFeedbackFiles'

const ACCEPTED_FILES = 'image/jpeg,image/png,image/webp,video/mp4,video/quicktime'
const FIELD = 'min-h-30 w-full resize-none rounded-card border border-line bg-glass p-4 text-input text-text shadow-glass-well outline-none backdrop-glass placeholder:text-muted focus-visible:border-accent'
const FILES_ROW = 'flex items-center gap-2.5'
const THUMB = 'relative size-[4.5rem] flex-none overflow-hidden rounded-[1.125rem] shadow-glass-sm'
const VIDEO_THUMB = 'grid place-items-center bg-linear-to-br from-tone-violet to-[#3b2f9a] text-white'
const REMOVE = 'absolute top-1 right-1 grid size-6 place-items-center rounded-full border-0 bg-black/45 p-0 text-white'
const DURATION = 'absolute bottom-1.5 left-1.5 rounded-lg bg-black/45 px-1.5 text-[0.6875rem] font-action text-white'
const ADD_FILE = 'relative grid size-[4.5rem] flex-none cursor-pointer place-items-center rounded-[1.125rem] border-[1.5px] border-dashed border-accent/55 bg-glass text-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent'
const THANKS = 'flex flex-col items-center gap-3.5 py-6 text-center'
const DROP = 'grid size-26 place-items-center rounded-full bg-tone-violet text-white shadow-glass-accent [&_svg]:size-12'

function Thumb({ attachment, onRemove }: { attachment: Attachment; onRemove: () => void }) {
  return (
    <motion.span className={cn(THUMB, attachment.kind === 'video' && VIDEO_THUMB)} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={LIQUID_SPRING}>
      {attachment.previewUrl && <img className="size-full object-cover" src={attachment.previewUrl} alt="" />}
      {attachment.duration !== null && <span className={DURATION}>{formatDuration(attachment.duration)}</span>}
      <button type="button" className={REMOVE} aria-label={strings.feedbackRemoveFile} onClick={onRemove}><CloseIcon /></button>
    </motion.span>
  )
}

function Thanks({ onDone }: { onDone: () => void }) {
  return (
    <div className={THANKS}>
      <motion.span className={DROP} initial={{ scale: 0.2 }} animate={{ scale: 1 }} transition={LIQUID_SPRING} aria-hidden="true"><CheckIcon /></motion.span>
      <h2 className={SHEET_TITLE}>{strings.feedbackThanks}</h2>
      <p className="m-0 text-muted">{strings.feedbackThanksLine}</p>
      <Button variant="secondary" onClick={onDone}>{strings.feedbackDone}</Button>
    </div>
  )
}

export function FeedbackSheet({ onClose }: { onClose: () => void }) {
  const [type, setType] = useState<FeedbackType>(FEEDBACK_TYPES[0])
  const [text, setText] = useState('')
  const [empty, setEmpty] = useState(false)
  const [sent, setSent] = useState(false)
  const files = useFeedbackFiles()
  const submit = useSubmit()
  const kinds = files.attachments.map((attachment) => attachment.kind)
  const hint = kinds.length === 0 ? strings.feedbackFilesEmpty : kinds.includes('video') ? strings.feedbackVideoLimit : strings.feedbackFilesLeft(MAX_PHOTOS - kinds.length, MAX_PHOTOS)
  const problem = empty ? strings.feedbackEmpty : files.problem ? strings.feedbackProblems[files.problem] : submit.error?.message

  const send = async () => {
    if (isEmptyFeedback(text, files.attachments.length)) {
      setEmpty(true)
      return
    }
    const result = await submit.run(() => sendFeedback(type, text, files.attachments.map((attachment) => attachment.file)), strings.feedbackFailed)
    if (result.ok) setSent(true)
  }

  return (
    <Sheet label={strings.feedbackTitle} onClose={onClose}>
      {sent ? <Thanks onDone={onClose} /> : (
        <>
          <h2 className={SHEET_TITLE}>{strings.feedbackQuestion}</h2>
          <Segmented label={strings.feedbackTypeLabel} options={FEEDBACK_TYPES} value={type} optionKey={(option) => option} optionLabel={(option) => strings.feedbackTypes[option]} onChange={setType} />
          <textarea
            className={cn(FIELD, empty && FIELD_INVALID)}
            aria-label={strings.feedbackTextLabel}
            placeholder={strings.feedbackPlaceholders[type]}
            maxLength={MAX_FEEDBACK_TEXT}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setEmpty(false)
            }}
          />
          <div className={FILES_ROW}>
            {files.attachments.map((attachment) => <Thumb key={attachment.id} attachment={attachment} onRemove={() => files.remove(attachment.id)} />)}
            {canAttach(kinds, 'photo') && (
              <label className={ADD_FILE}>
                <span className="sr-only">{strings.feedbackAttach}</span>
                <AttachIcon />
                <input
                  className="sr-only"
                  type="file"
                  accept={ACCEPTED_FILES}
                  multiple
                  onChange={(event) => {
                    void files.add([...(event.target.files ?? [])])
                    event.target.value = ''
                  }}
                />
              </label>
            )}
            <span className={CAPTION}>{hint}</span>
          </div>
          {problem && <p className={ERROR_TEXT} role="alert">{problem}</p>}
          <Button disabled={submit.pending} onClick={() => void send()}>{submit.pending ? strings.feedbackSending : strings.feedbackSend}</Button>
        </>
      )}
    </Sheet>
  )
}

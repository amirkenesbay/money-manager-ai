import { motion } from 'motion/react'
import { type KeyboardEvent, useState } from 'react'
import { useAskSuggestions } from '../ask/useAskSuggestions'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Chip } from '../ui/Chip'
import { MicIcon, SendIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { prefersLessMotion } from '../ui/motion'
import { AiMessage, ChatHeader } from './ChatParts'

const MAX_TYPED_LENGTH = 500
const SUGGESTED_EXAMPLES = 2
const SUGGESTED_QUESTIONS = 2
const EXAMPLE_QUOTES = /^[«“]|[»”]$/g
const ICON_SWAP = { scale: 0.6, opacity: 0 }
const COMPOSER = 'glass flex min-h-13 items-end gap-2 rounded-3xl py-1 pr-1 pl-4'
const FIELD = 'max-h-24 min-w-0 grow resize-none self-center border-0 bg-transparent p-0 text-input leading-6 text-text outline-none [field-sizing:content] placeholder:text-muted'
const ACTION_BUTTON = 'inline-flex size-touch shrink-0 items-center justify-center rounded-full border-0 bg-glass-accent p-0 text-on-glass-accent shadow-glass-accent [&_svg]:size-5'

const unquoted = (example: string) => example.replace(EXAMPLE_QUOTES, '')

export function ComposeScreen({ groupId, initialText, onSend, onAsk, onRecord, onCancel }: {
  groupId: string
  initialText: string
  onSend: (text: string) => void
  onAsk: (question: string) => void
  onRecord: () => void
  onCancel: () => void
}) {
  const suggestions = useAskSuggestions(groupId)
  const [text, setText] = useState(initialText)
  const trimmed = text.trim()
  const questions = suggestions?.topics.flatMap((topic) => topic.questions).slice(0, SUGGESTED_QUESTIONS) ?? []
  const submit = () => {
    if (trimmed) onSend(trimmed)
  }
  const submitOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }
  return (
    <>
      <ChatHeader onBack={onCancel} />
      <AiMessage>{strings.askBarPlaceholder}</AiMessage>
      <BottomBar className="flex-col gap-2.5">
        {!trimmed && (
          <div className="flex flex-wrap justify-end gap-2">
            {strings.voiceExamples.slice(0, SUGGESTED_EXAMPLES).map((example) => (
              <Chip key={example} className="text-accent" onClick={() => setText(unquoted(example))}>{example}</Chip>
            ))}
            {questions.map((question) => (
              <Chip key={question} className="text-left text-accent" onClick={() => onAsk(question)}>{question}</Chip>
            ))}
          </div>
        )}
        <div className={COMPOSER}>
          <textarea
            className={FIELD}
            rows={1}
            enterKeyHint="send"
            maxLength={MAX_TYPED_LENGTH}
            autoFocus
            aria-label={strings.composerPlaceholder}
            placeholder={strings.composerPlaceholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={submitOnEnter}
          />
          <button
            type="button"
            className={ACTION_BUTTON}
            aria-label={trimmed ? strings.askTypeSend : strings.recordVoice}
            onClick={trimmed ? submit : onRecord}
          >
            <motion.span
              key={trimmed ? 'send' : 'mic'}
              className="inline-flex"
              initial={prefersLessMotion() ? false : ICON_SWAP}
              animate={{ scale: 1, opacity: 1 }}
              transition={LIQUID_SPRING}
            >
              {trimmed ? <SendIcon /> : <MicIcon />}
            </motion.span>
          </button>
        </div>
      </BottomBar>
    </>
  )
}

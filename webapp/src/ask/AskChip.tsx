import { useState } from 'react'
import { strings } from '../strings'
import { CloseIcon, SparkIcon } from '../ui/icons'
import { isFlagStored, storeFlag } from '../ui/storedFlag'
import { Chip } from '../ui/Chip'

const DISMISSED_KEY_PREFIX = 'ask.chip.'

export type AskChipPlace = 'budget' | 'reports'

export function AskChip({ place, question, onAsk }: { place: AskChipPlace; question: string; onAsk: (question: string) => void }) {
  const [dismissed, setDismissed] = useState(() => isFlagStored(DISMISSED_KEY_PREFIX + place))
  if (dismissed) return null
  const hide = () => {
    storeFlag(DISMISSED_KEY_PREFIX + place)
    setDismissed(true)
  }
  return (
    <span className="mt-3 inline-flex items-center gap-1">
      <Chip className="text-left text-sm text-accent" onClick={() => { hide(); onAsk(question) }}><SparkIcon />{question}</Chip>
      <button type="button" className="inline-flex size-touch items-center justify-center border-0 bg-transparent text-muted" aria-label={strings.askChipHide} onClick={hide}><CloseIcon /></button>
    </span>
  )
}

import { strings } from '../strings'
import { Button } from '../ui/Button'
import { MicIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { SkeletonRows } from '../ui/Skeleton'
import { useAskSuggestions } from './useAskSuggestions'
import { Chip } from '../ui/Chip'
import { SECTION_TITLE, SHEET_TITLE } from '../ui/textStyles'

const SKELETON_ROWS = 3

export function AskTopicsSheet({ groupId, onAsk, onRecord, onClose }: {
  groupId: string
  onAsk: (question: string) => void
  onRecord: () => void
  onClose: () => void
}) {
  const suggestions = useAskSuggestions(groupId)
  return (
    <Sheet label={strings.askTopicsTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.askTopicsTitle}</h2>
      {suggestions === null && <SkeletonRows count={SKELETON_ROWS} />}
      {suggestions?.topics.map((topic) => (
        <section key={topic.topic} className="mb-4 flex flex-col gap-2" aria-label={topic.title}>
          <h3 className={SECTION_TITLE}>{topic.title}</h3>
          <div className="flex flex-wrap gap-2">
            {topic.questions.map((question) => (
              <Chip key={question} className="text-left text-sm text-accent" onClick={() => onAsk(question)}>{question}</Chip>
            ))}
          </div>
        </section>
      ))}
      <Button onClick={onRecord}><MicIcon />{strings.askByVoice}</Button>
    </Sheet>
  )
}

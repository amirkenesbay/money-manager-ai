import { useState } from 'react'
import type { Category, Group, Operation } from '../api/types'
import { useCategories } from '../categories/useCategories'
import { toIsoDate } from '../format'
import { CalendarSheet } from '../operation/CalendarSheet'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { useSubmit } from '../ui/useSubmit'
import { type Draft, draftReady, repeatedKeys, saveDraft, withCategory } from './drafts'
import { type RepeatOutcome, startRepeating } from '../recurring/repeatOperation'
import { ERROR_TEXT } from '../ui/textStyles'
import { CategorySheet, TextSheet } from './VoiceSheets'
import { DraftCard, type Field } from './DraftCard'

export function VoiceConfirm({ group, userId, language, initialDrafts, onSayAgain, againLabel = strings.sayAgain, onClose, onSaved }: {
  group: Group
  userId: number
  language: string
  initialDrafts: Draft[]
  onSayAgain: () => void
  againLabel?: string
  onClose: () => void
  onSaved: (operations: Operation[], repeat?: RepeatOutcome) => void
}) {
  const [drafts, setDrafts] = useState(initialDrafts)
  const [editing, setEditing] = useState<{ key: string; field: Field } | null>(null)
  const categories = useCategories(group.id)
  const submit = useSubmit()
  const allReady = drafts.length > 0 && drafts.every(draftReady)
  const editedDraft = editing ? drafts.find((draft) => draft.key === editing.key) : undefined

  const update = (next: Draft) => setDrafts((list) => list.map((draft) => (draft.key === next.key ? next : draft)))
  const remove = (key: string) => setDrafts((list) => list.filter((draft) => draft.key !== key))
  const repeated = repeatedKeys(drafts)
  const closeField = () => setEditing(null)

  const save = async () => {
    const saved: Operation[] = []
    const created = new Map<string, Category>()
    const savedKeys = new Set<string>()
    let repeat: RepeatOutcome | undefined
    const result = await submit.run(async () => {
      for (const draft of drafts) {
        const operation = await saveDraft(group.id, draft, created)
        saved.push(operation)
        savedKeys.add(draft.key)
        if (draft.repeat) repeat = await startRepeating(group.id, operation, draft.repeat)
      }
      return saved
    }, strings.saveFailed)
    if (result.ok) onSaved(result.value, repeat)
    else setDrafts((list) => list.filter((draft) => !savedKeys.has(draft.key)))
  }

  return (
    <>
      <ScreenHeader title={drafts.length > 1 ? strings.confirmManyTitle : strings.confirmOneTitle} onBack={onClose} />
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {drafts.map((draft) => (
          <li key={draft.key}>
            <DraftCard
              draft={draft}
              group={group}
              userId={userId}
              language={language}
              removable={drafts.length > 1}
              repeated={repeated.has(draft.key)}
              onChange={update}
              onEdit={(field) => setEditing({ key: draft.key, field })}
              onRemove={() => remove(draft.key)}
            />
          </li>
        ))}
      </ul>
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <BottomBar>
        <Button variant="secondary" onClick={onSayAgain}>{againLabel}</Button>
        <Button disabled={!allReady || submit.pending} onClick={save}>
          {submit.pending ? strings.saving : drafts.length > 1 ? strings.saveCount(drafts.length) : strings.save}
        </Button>
      </BottomBar>
      {editing && editedDraft && editing.field === 'date' && (
        <CalendarSheet
          value={editedDraft.operationDate}
          max={toIsoDate(new Date())}
          language={language}
          onPick={(operationDate) => {
            update({ ...editedDraft, operationDate })
            closeField()
          }}
          onClose={closeField}
        />
      )}
      {editing && editedDraft && editing.field === 'category' && (
        <CategorySheet
          draft={editedDraft}
          categories={categories.state.status === 'ready' ? categories.state.data : []}
          onPick={(category) => {
            update(withCategory(editedDraft, category))
            closeField()
          }}
          onClose={closeField}
        />
      )}
      {editing && editedDraft && (editing.field === 'amount' || editing.field === 'comment') && (
        <TextSheet
          field={editing.field}
          draft={editedDraft}
          onDone={(next) => {
            update(next)
            closeField()
          }}
          onClose={closeField}
        />
      )}
    </>
  )
}


import { useState } from 'react'
import type { DigestKind, Me } from '../api/types'
import { setDigestMuted } from '../me/meApi'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { Switch } from '../ui/Switch'
import { DIGEST_KINDS } from './digestKinds'
import { CAPTION, SHEET_TITLE } from '../ui/textStyles'
import { ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'

export function DigestsSheet({ me, onChanged, onFailed, onClose }: {
  me: Me
  onChanged: (me: Me) => void
  onFailed: () => void
  onClose: () => void
}) {
  const [pending, setPending] = useState<DigestKind | null>(null)

  const toggle = async (kind: DigestKind, enabled: boolean) => {
    setPending(kind)
    try {
      onChanged(await setDigestMuted(kind, !enabled))
    } catch {
      onFailed()
    } finally {
      setPending(null)
    }
  }

  return (
    <Sheet label={strings.digestsTitle} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.digestsTitle}</h2>
      <ul className="m-0 list-none p-0">
        {DIGEST_KINDS.map((kind) => (
          <li key={kind} className="flex min-h-14 items-center gap-3 border-line py-2 not-first:border-t">
            <span className={ROW_MAIN}>
              <span className={ROW_TITLE}>{strings.digestLabels[kind]}</span>
              <span className={CAPTION}>{strings.digestSchedules[kind]}</span>
            </span>
            <Switch
              checked={!me.mutedDigests.includes(kind)}
              label={strings.digestLabels[kind]}
              disabled={pending === kind}
              onChange={(enabled) => void toggle(kind, enabled)}
            />
          </li>
        ))}
      </ul>
      <Button onClick={onClose}>{strings.done}</Button>
    </Sheet>
  )
}

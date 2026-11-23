import { useCallback } from 'react'
import type { Group } from '../api/types'
import { useAsync } from '../api/useAsync'
import { strings } from '../strings'
import { shareToTelegram } from '../telegram/share'
import { useBackButton } from '../telegram/useBackButton'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { GlassIcon } from '../ui/GlassIcon'
import { LinkIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { SkeletonRows } from '../ui/Skeleton'
import { HINT, TITLE } from '../ui/textStyles'
import { fetchInvite } from './groupsApi'
import { type GroupPurpose, purposeIcon } from './groupPurposes'

const READY = 'flex flex-1 flex-col items-center gap-3.5 pt-10 text-center animate-[appear_0.5s_var(--liquid-settle)_both]'
const BIG_ICON = 'size-23 rounded-[1.875rem] [&_svg]:size-13.5'
const LINK = 'glass flex h-14 w-full items-center gap-2.5 rounded-[1.375rem] px-4 font-num text-sm text-muted [&_svg]:flex-none [&_svg]:text-accent'

export function GroupReady({ group, purpose, onLater }: { group: Group; purpose: GroupPurpose | null; onLater: () => void }) {
  const loadInvite = useCallback((signal: AbortSignal) => fetchInvite(group.id, signal), [group.id])
  const invite = useAsync(loadInvite)
  const url = invite.state.status === 'ready' ? invite.state.data.url : null
  useBackButton(onLater)

  return (
    <>
      <section className={READY} aria-label={strings.groupReadyTitle(group.name)}>
        <GlassIcon kind={purposeIcon(purpose)} className={BIG_ICON} />
        <h1 className={cn(TITLE, 'mt-1.5 break-words')}>{strings.groupReadyTitle(group.name)}</h1>
        <p className={cn(HINT, '-mt-1.5')}>{strings.groupReadyHint}</p>
        {invite.state.status === 'loading' && <SkeletonRows count={1} />}
        {invite.state.status === 'error' && <LoadError message={invite.state.message} onRetry={invite.reload} />}
        {url && <p className={LINK}><LinkIcon /><span className="truncate">{url}</span></p>}
      </section>
      <BottomBar className="flex-col">
        <Button disabled={url === null} onClick={() => url && shareToTelegram(strings.shareText(group.name), url)}>{strings.groupShareInvite}</Button>
        <Button variant="secondary" onClick={onLater}>{strings.later}</Button>
      </BottomBar>
    </>
  )
}

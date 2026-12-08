import type { AnswerLink, Group, Me, Operation } from '../api/types'
import type { RepeatOutcome } from '../recurring/repeatOperation'
import type { SaveResult } from '../operation/OperationForm'
import { strings } from '../strings'
import { lazyNamed } from '../ui/lazyNamed'
import type { Notify } from '../ui/useToast'
import type { Overlay, Workspace } from './mainTypes'
import { OperationOverlay } from './OperationOverlay'
import { SectionScreen } from './SectionScreen'

const AccountsScreen = lazyNamed(() => import('../accounts/AccountsScreen'), 'AccountsScreen')
const TransferScreen = lazyNamed(() => import('../accounts/TransferScreen'), 'TransferScreen')
const VoiceFlow = lazyNamed(() => import('../voice/VoiceFlow'), 'VoiceFlow')

export interface OverlayRoutes {
  open: (next: Overlay) => void
  goBack: (next: Overlay | null, after?: () => void) => void
  close: () => void
  refresh: () => void
  notify: Notify
  recorded: (operations: Operation[], repeat?: RepeatOutcome) => void
  saved: (result: SaveResult) => void
  deleted: (operation: Operation) => void
  balanceChanged: (group: Group) => void
  openLink: (link: AnswerLink) => void
  closeImport: (showOperations: boolean) => void
}

export function OverlayScreens({ overlay, me, group, workspace, importToken, routes }: {
  overlay: Overlay
  me: Me
  group: Group
  workspace: Workspace
  importToken: string | null
  routes: OverlayRoutes
}) {
  const { open, goBack, close, refresh, notify } = routes
  switch (overlay.kind) {
    case 'section':
      return (
        <SectionScreen
          key={overlay.section}
          section={overlay.section}
          workspace={workspace}
          importToken={importToken}
          onBack={() => routes.closeImport(false)}
          onRecord={(currency, amount) => open({ kind: 'form', operation: null, currency, amount })}
          onOpenOperations={() => routes.closeImport(true)}
        />
      )
    case 'voice':
      return (
        <VoiceFlow
          me={me}
          group={group}
          start={overlay.start}
          onClose={close}
          onManual={() => open({ kind: 'form', operation: null })}
          onSaved={routes.recorded}
          onLoanSaved={(toast) => {
            goBack(null, refresh)
            notify(toast)
          }}
          onTransfer={(transfer) => open({ kind: 'transfer', fromAccountId: transfer.fromAccountId, toAccountId: transfer.toAccountId, amount: transfer.amount ?? '', back: null })}
          onOpenLink={routes.openLink}
        />
      )
    case 'accounts':
      return (
        <AccountsScreen
          group={group}
          userId={me.userId}
          language={me.language}
          initialBank={overlay.bank}
          startCreating={overlay.create === true}
          navigation={{
            onBack: close,
            onTransfer: (fromAccountId, toAccountId) => open({ kind: 'transfer', fromAccountId, toAccountId, amount: '', back: { kind: 'accounts', bank: overlay.bank } }),
            onChanged: notify,
            onRecord: ({ accountId, amount, type }) => open({ kind: 'form', operation: null, type, amount, accountId }),
          }}
        />
      )
    case 'transfer':
      return (
        <TransferScreen
          group={group}
          userId={me.userId}
          language={me.language}
          initialFromId={overlay.fromAccountId}
          initialToId={overlay.toAccountId ?? null}
          initialAmount={overlay.amount}
          onBack={() => goBack(overlay.back)}
          onExit={() => goBack({ kind: 'form', operation: null, amount: overlay.amount })}
          onDone={(amount) => {
            goBack(overlay.back, refresh)
            notify({ title: strings.accountTransferDone, subject: { kind: 'wallet', label: amount, money: true, change: 'saved' } })
          }}
        />
      )
    default:
      return (
        <OperationOverlay
          overlay={overlay}
          group={group}
          me={me}
          onClose={() => goBack(null)}
          onEdit={(operation) => open({ kind: 'form', operation })}
          onBackToDetail={(operation) => goBack({ kind: 'detail', operation })}
          onSaved={routes.saved}
          onDeleted={routes.deleted}
          onBalanceChanged={routes.balanceChanged}
          onTransfer={(fromAccountId, amount) => open({ kind: 'transfer', fromAccountId, amount, back: null })}
        />
      )
  }
}

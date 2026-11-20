import type { AppTheme, Me } from '../api/types'
import { updateMe } from '../me/meApi'
import { strings } from '../strings'
import { applyThemePreference, themeName } from '../theme/theme'
import { CheckIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { cn } from '../ui/cn'
import { RADIO_MARK } from './moreStyles'
import { SHEET_TITLE } from '../ui/textStyles'
import { selectionTick } from '../telegram/haptics'

const PREVIEW = 'relative flex h-26 w-18 flex-col gap-1.5 overflow-hidden rounded-2xl px-2 py-3 shadow-[inset_0_0_0_1px_var(--line)] *:h-5 *:rounded-[0.4375rem] *:first:h-8'

const PREVIEW_LOOK: Record<AppTheme, string> = {
  LIGHT: '[background:radial-gradient(circle_at_20%_15%,#43d08a99,transparent_55%),#e9efec] *:[background:rgba(255,255,255,0.7)]',
  DARK: '[background:radial-gradient(circle_at_20%_15%,#0f6e45cc,transparent_55%),#070c0b] *:[background:rgba(255,255,255,0.14)]',
  SYSTEM: '[background:linear-gradient(90deg,#e9efec_50%,#070c0b_50%)] *:[background:linear-gradient(90deg,rgba(255,255,255,0.75)_50%,rgba(255,255,255,0.16)_50%)]',
}

const THEMES: AppTheme[] = ['SYSTEM', 'LIGHT', 'DARK']

export function ThemeSheet({ me, onChanged, onFailed, onClose }: {
  me: Me
  onChanged: (me: Me) => void
  onFailed: () => void
  onClose: () => void
}) {
  const pick = (theme: AppTheme) => {
    if (theme === me.theme) return
    selectionTick()
    applyThemePreference(theme)
    updateMe({ theme }).then(onChanged).catch(() => {
      applyThemePreference(me.theme)
      onFailed()
    })
  }

  return (
    <Sheet label={strings.themeLabel} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.themeLabel}</h2>
      <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label={strings.themeLabel}>
        {THEMES.map((theme) => (
          <button key={theme} type="button" role="radio" aria-checked={theme === me.theme} className="group glass pressable flex flex-col items-center gap-2.5 rounded-[1.375rem] border-0 px-2 pt-2.5 pb-3 text-sm font-label text-text aria-checked:shadow-[var(--glass-shadow-sm),0_0_0_2px_var(--accent)] press-well" onClick={() => pick(theme)}>
            <span className={cn(PREVIEW, PREVIEW_LOOK[theme])} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>{themeName(theme)}</span>
            <span className={RADIO_MARK} aria-hidden="true"><CheckIcon /></span>
          </button>
        ))}
      </div>
    </Sheet>
  )
}

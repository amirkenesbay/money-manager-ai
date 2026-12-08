import { useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { Group, Me } from '../api/types'
import { REMINDERS_CACHE_KEY } from '../api/cacheKeys'
import { useAsync } from '../api/useAsync'
import { useCategories } from '../categories/useCategories'
import { formatDate } from '../format'
import { currencyBadge } from '../groups/currencies'
import { CurrencySheet } from '../groups/CurrencySheet'
import { MonthStartSheet } from '../groups/MonthStartSheet'
import { isLanguage, LANGUAGE_NAMES } from '../i18n/languages'
import { fetchReminders } from '../reminders/remindersApi'
import { strings } from '../strings'
import { useHomeScreen } from '../telegram/homeScreen'
import { deviceTimezone, describeTimezone } from '../me/timezone'
import { Button } from '../ui/Button'
import { GlassIcon } from '../ui/GlassIcon'
import type { ToastMessage } from '../ui/Toast'
import { currencyToast } from '../groups/groupToast'
import { SettingsRow } from '../ui/SettingsRow'
import { ThemeSheet } from './ThemeSheet'
import { themeName } from '../theme/theme'
import { TimezoneSheet } from './TimezoneSheet'
import { DIGEST_KINDS } from './digestKinds'
import { DigestsSheet } from './DigestsSheet'
import { ApplePaySoonSheet } from './ApplePaySoonSheet'
import { ExportSheet } from './ExportSheet'
import { BalanceSheet } from './BalanceSheet'
import { LanguageSheet } from './LanguageSheet'
import type { Notify } from '../ui/useToast'
import { FeedbackSheet } from '../feedback/FeedbackSheet'
import { FIELD_LABEL } from '../ui/fieldStyles'
import { AVATAR, CARD } from '../ui/styles'
import { CAPTION, TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { ROW_MAIN, ROW_TITLE, SETTINGS_LIST } from '../ui/rowStyles'

export type Section = 'accounts' | 'categories' | 'groups' | 'reminders' | 'recurring' | 'premium' | 'debts' | 'import' | 'converter'

type SheetKind = 'language' | 'theme' | 'timezone' | 'currency' | 'balance' | 'monthStart' | 'digests' | 'export' | 'paymentHook' | 'feedback'

export function MoreScreen({ me, group, groups, name, onMeChanged, onGroupUpdated, onOpenSection, onShowWelcome, notify }: {
  me: Me
  group: Group
  groups: Group[]
  name: string
  onMeChanged: (me: Me) => void
  onGroupUpdated: (group: Group) => void
  onOpenSection: (section: Section) => void
  onShowWelcome: () => void
  notify: Notify
}) {
  const [sheet, setSheet] = useState<SheetKind | null>(null)
  const homeScreen = useHomeScreen()

  const categories = useCategories(group.id)
  const reminders = useAsync(fetchReminders, REMINDERS_CACHE_KEY)
  const { subscription, language } = me
  const paid = subscription.tier === 'PAID'
  const categoryCount = categories.state.status === 'ready' ? String(categories.state.data.length) : undefined
  const activeReminders = reminders.state.status === 'ready' ? strings.remindersOn(reminders.state.data.filter((reminder) => reminder.isActive).length) : undefined

  const groupSaved = (next: Group, toast: ToastMessage) => {
    setSheet(null)
    onGroupUpdated(next)
    notify(toast)
  }

  return (
    <>
      <h1 className={TITLE}>{strings.moreTitle}</h1>
      <ScreenTour hint="MORE" />
      <section className={cn(CARD, 'flex-row items-center gap-3.5 p-4')}>
        <span className={AVATAR} aria-hidden="true">{name.charAt(0)}</span>
        <span className={ROW_MAIN}>
          <span className={ROW_TITLE}>{name}</span>
          <span className={CAPTION}>{!paid ? strings.tierFree : subscription.expiresAt ? strings.tierPaid(formatDate(subscription.expiresAt, language)) : strings.tierForever}</span>
        </span>
        <Button size="small" onClick={() => onOpenSection('premium')}>{strings.premiumButton}</Button>
      </section>

      <h2 className={FIELD_LABEL}>{strings.manageSection}</h2>
      <ul className={SETTINGS_LIST} {...tourTarget('more-manage')}>
        <li><SettingsRow icon={<GlassIcon kind="wallet" size="sm" />} label={strings.accountsTitle} onClick={() => onOpenSection('accounts')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="groups" size="sm" />} label={strings.groupsTitle} value={String(groups.length)} onClick={() => onOpenSection('groups')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="categories" size="sm" />} label={strings.categoriesTitle} value={categoryCount} onClick={() => onOpenSection('categories')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="bell" size="sm" />} label={strings.remindersTitle} value={activeReminders} onClick={() => onOpenSection('reminders')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="recurring" size="sm" />} label={strings.recurringTitle} onClick={() => onOpenSection('recurring')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="debts" size="sm" />} label={strings.debtsTitle} onClick={() => onOpenSection('debts')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="converter" size="sm" />} label={strings.converterTitle} onClick={() => onOpenSection('converter')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="export" size="sm" />} label={strings.exportTitle} onClick={() => setSheet('export')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="import" size="sm" />} label={strings.importRow} onClick={() => onOpenSection('import')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="pay" size="sm" />} label={strings.paymentHookTitle} onClick={() => setSheet('paymentHook')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="digests" size="sm" />} label={strings.digestsTitle} value={strings.digestsOn(DIGEST_KINDS.length - me.mutedDigests.length)} onClick={() => setSheet('digests')} /></li>
      </ul>

      <h2 className={FIELD_LABEL}>{strings.preferencesSection}</h2>
      <ul className={SETTINGS_LIST} {...tourTarget('more-preferences')}>
        <li><SettingsRow icon={<GlassIcon kind="language" size="sm" />} label={strings.languageLabel} value={isLanguage(language) ? LANGUAGE_NAMES[language] : language} onClick={() => setSheet('language')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="theme" size="sm" />} label={strings.themeLabel} value={themeName(me.theme)} onClick={() => setSheet('theme')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="currency" size="sm" />} label={strings.currencyLabel} value={currencyBadge(group.currency)} onClick={() => setSheet('currency')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="clock" size="sm" />} label={strings.timezoneLabel} value={describeTimezone(me.timezone ?? deviceTimezone())} onClick={() => setSheet('timezone')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="calendar" size="sm" />} label={strings.monthStartLabel} value={strings.monthStartValue(group.monthStartDay)} onClick={() => setSheet('monthStart')} /></li>
        <li><SettingsRow icon={<GlassIcon kind="wallet" size="sm" />} label={strings.balanceNowTitle} onClick={() => setSheet('balance')} /></li>
        {homeScreen.state === 'available' && <li><SettingsRow icon={<GlassIcon kind="device" size="sm" />} label={strings.homeScreenRow} onClick={homeScreen.add} /></li>}
      </ul>

      <h2 className={FIELD_LABEL}>{strings.helpSection}</h2>
      <ul className={SETTINGS_LIST}>
        <li {...tourTarget('more-help')}><SettingsRow icon={<GlassIcon kind="help" size="sm" />} label={strings.howToUse} onClick={onShowWelcome} /></li>
        <li><SettingsRow icon={<GlassIcon kind="chat" size="sm" />} label={strings.feedbackTitle} onClick={() => setSheet('feedback')} /></li>
      </ul>

      {sheet === 'language' && (
        <LanguageSheet
          me={me}
          onChanged={(next) => {
            setSheet(null)
            onMeChanged(next)
            notify({ title: strings.languageChangedToast, subject: { kind: 'language', label: isLanguage(next.language) ? LANGUAGE_NAMES[next.language] : undefined, change: 'changed' } })
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'export' && (
        <ExportSheet
          group={group}
          onSent={(count) => {
            setSheet(null)
            notify({ title: strings.exportSentToast, subject: { kind: 'export', label: strings.exportSentDetail(count), change: 'saved' } })
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'digests' && (
        <DigestsSheet me={me} onChanged={onMeChanged} onFailed={() => notify({ tone: 'error', title: strings.toggleFailed })} onClose={() => setSheet(null)} />
      )}
      {sheet === 'theme' && <ThemeSheet me={me} onChanged={onMeChanged} onFailed={() => notify({ tone: 'error', title: strings.saveFailed })} onClose={() => setSheet(null)} />}
      {sheet === 'timezone' && <TimezoneSheet me={me} onChanged={onMeChanged} onFailed={() => notify({ tone: 'error', title: strings.saveFailed })} onClose={() => setSheet(null)} />}
      {sheet === 'currency' && <CurrencySheet group={group} language={me.language} onSaved={(next, undo) => groupSaved(next, currencyToast(next, undo))} onClose={() => setSheet(null)} />}
      {sheet === 'monthStart' && <MonthStartSheet group={group} onSaved={(next) => groupSaved(next, { title: strings.monthStartChangedToast, subject: { kind: 'calendar', label: next.name, change: 'changed' } })} onClose={() => setSheet(null)} />}
      {sheet === 'paymentHook' && <ApplePaySoonSheet language={me.language} onClose={() => setSheet(null)} />}
      {sheet === 'feedback' && <FeedbackSheet onClose={() => setSheet(null)} />}
      {sheet === 'balance' && <BalanceSheet group={group} onSaved={(next) => groupSaved(next, { title: strings.balanceSavedToast, subject: { kind: 'wallet', label: next.name, change: 'saved' } })} onClose={() => setSheet(null)} />}
    </>
  )
}

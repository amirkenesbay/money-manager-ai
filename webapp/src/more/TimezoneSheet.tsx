import { useState } from 'react'
import type { Me } from '../api/types'
import { updateMe } from '../me/meApi'
import { deviceTimezone, searchZones, shortOffset, zoneCity, zoneCountry, zoneTime } from '../me/timezone'
import { strings } from '../strings'
import { CheckIcon, SearchIcon } from '../ui/icons'
import { Sheet } from '../ui/Sheet'
import { Switch } from '../ui/Switch'
import { RADIO_MARK } from './moreStyles'
import { GLASS_LIST } from '../ui/styles'
import { SEARCH_FIELD, SEARCH_INPUT } from '../ui/fieldStyles'
import { AMOUNT, CAPTION, HINT, SHEET_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'

const ZONE_ROW = "group flex min-h-14 items-center gap-3 rounded-[1.125rem] border-0 bg-transparent py-0 pr-3 pl-2 text-left text-text row-divider [--divider-inset:3.75rem] [&+&]:before:content-[''] aria-checked:bg-[color-mix(in_srgb,var(--accent)_14%,transparent)] aria-checked:shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--accent)_35%,transparent)] aria-checked:before:hidden [[aria-checked=true]+&]:before:hidden"

export function TimezoneSheet({ me, onChanged, onFailed, onClose }: {
  me: Me
  onChanged: (me: Me) => void
  onFailed: () => void
  onClose: () => void
}) {
  const [query, setQuery] = useState('')
  const current = me.timezone ?? deviceTimezone()
  const now = new Date()

  const save = (timezone: string, timezoneAuto: boolean) => {
    updateMe({ timezone, timezoneAuto }).then(onChanged).catch(onFailed)
  }
  const toggleAuto = (auto: boolean) => save(auto ? deviceTimezone() : current, auto)

  return (
    <Sheet label={strings.timezoneLabel} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{strings.timezoneLabel}</h2>
      <label className="glass flex min-h-14 cursor-pointer items-center justify-between gap-3 rounded-[1.25rem] px-3.5 font-label">
        <span>{strings.timezoneAuto}</span>
        <Switch checked={me.timezoneAuto} label={strings.timezoneAuto} onChange={toggleAuto} />
      </label>
      {!me.timezoneAuto && (
        <>
          <label className={SEARCH_FIELD}>
            <SearchIcon />
            <input className={SEARCH_INPUT} type="search" enterKeyHint="search" aria-label={strings.timezoneSearch} placeholder={strings.timezoneSearch} value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <ZoneList zones={searchZones(query, me.language)} current={current} language={me.language} now={now} onPick={(zone) => save(zone, false)} />
        </>
      )}
    </Sheet>
  )
}

function ZoneList({ zones, current, language, now, onPick }: {
  zones: string[]
  current: string
  language: string
  now: Date
  onPick: (zone: string) => void
}) {
  if (zones.length === 0) return <p className={HINT}>{strings.timezoneNotFound}</p>
  return (
    <div className={GLASS_LIST} role="radiogroup" aria-label={strings.timezoneLabel}>
      {zones.map((zone) => {
        const country = zoneCountry(zone, language)
        return (
          <button key={zone} type="button" role="radio" aria-checked={zone === current} className={ZONE_ROW} onClick={() => onPick(zone)}>
            <span className={cn(AMOUNT, 'grid size-10 flex-none place-items-center rounded-[0.8125rem] bg-glass-strong text-sm text-muted shadow-[inset_0_1px_0_var(--glass-rim)] group-aria-checked:text-accent')} aria-hidden="true">{shortOffset(zone)}</span>
            <span className="flex min-w-0 flex-1 flex-col gap-px">
              <span className="font-label">{zoneCity(zone)}</span>
              {country && <span className={CAPTION}>{country}</span>}
            </span>
            <span className={cn(AMOUNT, 'text-lg text-muted')}>{zoneTime(zone, language, now)}</span>
            <span className={RADIO_MARK} aria-hidden="true"><CheckIcon /></span>
          </button>
        )
      })}
    </div>
  )
}

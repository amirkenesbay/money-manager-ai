import { strings } from '../strings'

const UTC_LABEL = 'UTC'
const GMT_LABEL = 'GMT'
const ZERO_OFFSET = '0'
const PATH_SEPARATOR = '/'
const WORD_SEPARATOR = /_/g
const MIN_SEARCH_LENGTH = 2
const MAX_SEARCH_RESULTS = 20
const TIME_FORMAT: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }

const POPULAR_ZONES: ReadonlyArray<readonly [string, string]> = [
  ['Asia/Almaty', 'KZ'],
  ['Asia/Aqtobe', 'KZ'],
  ['Asia/Tashkent', 'UZ'],
  ['Asia/Bishkek', 'KG'],
  ['Asia/Dushanbe', 'TJ'],
  ['Europe/Moscow', 'RU'],
  ['Asia/Yekaterinburg', 'RU'],
  ['Asia/Novosibirsk', 'RU'],
  ['Europe/Minsk', 'BY'],
  ['Europe/Kyiv', 'UA'],
  ['Asia/Tbilisi', 'GE'],
  ['Asia/Yerevan', 'AM'],
  ['Asia/Baku', 'AZ'],
  ['Asia/Dubai', 'AE'],
  ['Europe/Istanbul', 'TR'],
  ['Europe/Berlin', 'DE'],
  ['Europe/London', 'GB'],
  ['America/New_York', 'US'],
  ['Asia/Shanghai', 'CN'],
  ['Asia/Seoul', 'KR'],
]

const COUNTRY_OF = new Map(POPULAR_ZONES)

export const deviceTimezone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone

export function utcOffset(timezone: string): string {
  const offset = new Intl.DateTimeFormat('en', { timeZone: timezone, timeZoneName: 'shortOffset' })
    .formatToParts(new Date())
    .find((part) => part.type === 'timeZoneName')?.value ?? GMT_LABEL
  return offset.replace(GMT_LABEL, UTC_LABEL)
}

export const shortOffset = (timezone: string): string => utcOffset(timezone).replace(UTC_LABEL, '') || ZERO_OFFSET

export const zoneCity = (timezone: string): string =>
  strings.timezoneCities[timezone] ?? timezone.split(PATH_SEPARATOR).pop()?.replace(WORD_SEPARATOR, ' ') ?? timezone

export function zoneCountry(timezone: string, language: string): string | null {
  const code = COUNTRY_OF.get(timezone)
  if (!code) return null
  try {
    return new Intl.DisplayNames(language, { type: 'region' }).of(code) ?? null
  } catch {
    return null
  }
}

export const zoneTime = (timezone: string, language: string, now: Date): string =>
  new Intl.DateTimeFormat(language, { ...TIME_FORMAT, timeZone: timezone }).format(now)

export function describeTimezone(timezone: string): string {
  return `${zoneCity(timezone)}, ${utcOffset(timezone)}`
}

export function searchZones(query: string, language: string): string[] {
  const popular = POPULAR_ZONES.map(([zone]) => zone)
  const needle = query.trim().toLowerCase()
  if (needle.length < MIN_SEARCH_LENGTH) return popular
  const matches = (text: string | null) => text?.toLowerCase().includes(needle) ?? false
  const found = popular.filter((zone) => matches(zoneCity(zone)) || matches(zoneCountry(zone, language)))
  const others = Intl.supportedValuesOf('timeZone').filter((zone) => !COUNTRY_OF.has(zone) && matches(zone.replace(WORD_SEPARATOR, ' ')))
  return [...found, ...others].slice(0, MAX_SEARCH_RESULTS)
}

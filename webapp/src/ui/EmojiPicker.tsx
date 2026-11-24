import { useMemo, useState } from 'react'
import { strings } from '../strings'
import { EMOJI_GROUPS, searchEmoji } from './emojiCatalog'
import { FIELD_GROUP, FIELD_LABEL, TEXT_FIELD } from './fieldStyles'
import { CAPTION } from './textStyles'
import { cn } from './cn'
import { selectionTick } from '../telegram/haptics'

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(3rem,1fr))] gap-2.5'
const TILE = 'min-h-12 min-w-0 rounded-2xl border-0 bg-glass p-0 text-center text-[1.25rem] shadow-glass-sm backdrop-glass [transition:box-shadow_var(--press)] aria-pressed:shadow-glass-well aria-pressed:outline-2 aria-pressed:-outline-offset-2 aria-pressed:outline-accent'

const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

const firstGrapheme = (text: string): string => graphemes.segment(text.trim())[Symbol.iterator]().next().value?.segment ?? ''

export function EmojiPicker({ value, presets, suggestion = null, onChange }: {
  value: string
  presets: string[]
  suggestion?: string | null
  onChange: (emoji: string) => void
}) {
  const [libraryOpen, setLibraryOpen] = useState(false)
  const offered = [...new Set([suggestion, ...presets].filter((emoji): emoji is string => Boolean(emoji)))]
  const quick = (offered.includes(value) ? offered : [value, ...offered]).slice(0, presets.length)
  return (
    <fieldset className={FIELD_GROUP}>
      <legend className={FIELD_LABEL}>{strings.iconLabel}</legend>
      <div className={GRID}>
        {quick.map((emoji) => (
          <EmojiTile key={emoji} emoji={emoji} selected={emoji === value} onPick={onChange} />
        ))}
        <button type="button" className={cn(TILE, 'text-sm font-label text-muted')} aria-expanded={libraryOpen} onClick={() => setLibraryOpen(!libraryOpen)}>
          {libraryOpen ? strings.iconLess : strings.iconMore}
        </button>
      </div>
      {libraryOpen && <EmojiLibrary value={value} onChange={onChange} />}
    </fieldset>
  )
}

function EmojiLibrary({ value, onChange }: { value: string; onChange: (emoji: string) => void }) {
  const [query, setQuery] = useState('')
  const found = useMemo(() => searchEmoji(query), [query])
  const sections = EMOJI_GROUPS
    .map((group) => ({ group, items: found.filter((item) => item.group === group) }))
    .filter((section) => section.items.length > 0)
  return (
    <div className="mt-3.5 flex flex-col gap-3.5">
      <input
        className={TEXT_FIELD}
        type="search"
        aria-label={strings.iconSearchLabel}
        placeholder={strings.iconSearchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {sections.length === 0 && <p className={CAPTION}>{strings.iconSearchEmpty}</p>}
      {sections.map(({ group, items }) => (
        <section key={group} className="flex flex-col gap-2" aria-label={strings.emojiGroupNames[group]}>
          <p className={CAPTION}>{strings.emojiGroupNames[group]}</p>
          <div className={GRID}>
            {items.map((item) => <EmojiTile key={item.emoji} emoji={item.emoji} selected={item.emoji === value} onPick={onChange} />)}
          </div>
        </section>
      ))}
      <label className="flex items-center gap-3">
        <span className={CAPTION}>{strings.customIconLabel}</span>
        <input
          className={cn(TILE, 'w-12 text-text caret-transparent [line-height:inherit] placeholder:opacity-40')}
          aria-label={strings.customIconLabel}
          placeholder={strings.customIconPlaceholder}
          onChange={(event) => {
            const emoji = firstGrapheme(event.target.value)
            if (emoji) onChange(emoji)
          }}
        />
        <span className={cn(CAPTION, 'min-w-0')}>{strings.customIconHint}</span>
      </label>
    </div>
  )
}

function EmojiTile({ emoji, selected, onPick }: { emoji: string; selected: boolean; onPick: (emoji: string) => void }) {
  return (
    <button type="button" className={TILE} aria-label={emoji} aria-pressed={selected} onClick={() => { selectionTick(); onPick(emoji) }}>
      {emoji}
    </button>
  )
}

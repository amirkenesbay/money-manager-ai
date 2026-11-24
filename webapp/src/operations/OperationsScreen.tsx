import { useMemo, useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { CategoryType, Group, Me, Operation, OperationTotals } from '../api/types'
import { formatSignedMoney } from '../format'
import { useMembers } from '../groups/useMembers'
import { useCategories } from '../categories/useCategories'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ChipSelect } from '../ui/ChipSelect'
import { CalendarIcon, CloseIcon, SearchIcon, UserIcon } from '../ui/icons'
import { useDebounced } from '../ui/useDebounced'
import { LoadError } from '../ui/LoadError'
import { Segmented } from '../ui/Segmented'
import { SkeletonRows } from '../ui/Skeleton'
import { StateView } from '../ui/StateView'
import { OperationDays } from './OperationDays'
import type { OperationActions } from './operationActions'
import type { OperationsQuery } from './operationsApi'
import { DEFAULT_PERIOD, type Period, PERIODS, periodRange } from './periods'
import { useOperationsFeed } from './useOperationsFeed'
import { cn } from '../ui/cn'
import { TOTALS_LINE } from '../ui/styles'
import { SEARCH_CLEAR, SEARCH_FIELD, SEARCH_INPUT } from '../ui/fieldStyles'
import { AMOUNT, CAPTION, ERROR_TEXT, TITLE } from '../ui/textStyles'

const TYPE_FILTERS: (CategoryType | null)[] = [null, 'EXPENSE', 'INCOME']
const ALL_CATEGORIES = ''
const FEED_SKELETON_ROWS = 6
const ALL_MEMBERS = ''
const SEARCH_DELAY_MS = 300

export function OperationsScreen({ me, group, initialSearch = null, actions, onSelectOperation, onAddOperation }: {
  me: Me
  group: Group
  initialSearch?: string | null
  actions?: OperationActions
  onSelectOperation: (operation: Operation) => void
  onAddOperation: () => void
}) {
  const [period, setPeriod] = useState<Period>(DEFAULT_PERIOD)
  const [type, setType] = useState<CategoryType | null>(null)
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [creatorId, setCreatorId] = useState<number | null>(null)
  const [searchText, setSearchText] = useState(initialSearch ?? '')
  const search = useDebounced(searchText.trim(), SEARCH_DELAY_MS)
  const categories = useCategories(group.id)
  const query = useMemo<OperationsQuery>(
    () => ({ ...periodRange(period, new Date(), group.monthStartDay), type, categoryId, creatorId, search: search || null }),
    [period, type, categoryId, creatorId, search, group.monthStartDay],
  )

  const selectType = (next: CategoryType | null) => {
    setType(next)
    setCategoryId(null)
  }
  const resetFilters = () => {
    setPeriod(DEFAULT_PERIOD)
    selectType(null)
    setCreatorId(null)
    setSearchText('')
  }
  const filtered = period !== DEFAULT_PERIOD || type !== null || categoryId !== null || creatorId !== null || search !== ''
  const visibleCategories = categories.state.status === 'ready'
    ? categories.state.data.filter((category) => type === null || category.type === type)
    : []

  return (
    <>
      <h1 className={TITLE}>{strings.operationsTitle}</h1>
      {group.type === 'SHARED' && <p className={cn(CAPTION, '-mt-2.5')}>{strings.sharedGroupSubtitle(group.name, group.memberCount)}</p>}
      <Segmented
        label={strings.typeFilterLabel}
        options={TYPE_FILTERS}
        value={type}
        optionKey={(option) => option ?? 'all'}
        optionLabel={strings.typeFilter}
        onChange={selectType}
      />
      <ScreenTour hint="OPERATIONS" />
      <SearchField value={searchText} onChange={setSearchText} />
      <div className="flex flex-wrap gap-2.5" {...tourTarget('operations-filters')}>
        <ChipSelect
          label={strings.periodFilterLabel}
          icon={<CalendarIcon />}
          value={period}
          options={PERIODS.map((option) => ({ value: option, label: strings.period(option) }))}
          onChange={(value) => setPeriod(value as Period)}
        />
        {visibleCategories.length > 0 && (
          <ChipSelect
            label={strings.categoryFilterLabel}
            value={categoryId ?? ALL_CATEGORIES}
            options={[
              { value: ALL_CATEGORIES, label: strings.allCategories },
              ...visibleCategories.map((category) => ({ value: category.id, label: `${category.icon} ${category.name}` })),
            ]}
            onChange={(value) => setCategoryId(value || null)}
          />
        )}
        {group.type === 'SHARED' && <MemberFilter groupId={group.id} value={creatorId} onChange={setCreatorId} />}
      </div>
      <OperationsFeed me={me} group={group} query={query} actions={actions} filtered={filtered} onResetFilters={resetFilters} onAddOperation={onAddOperation} onSelectOperation={onSelectOperation} />
    </>
  )
}

function OperationsFeed({ me, group, query, actions, filtered, onResetFilters, onAddOperation, onSelectOperation }: {
  me: Me
  group: Group
  query: OperationsQuery
  actions?: OperationActions
  filtered: boolean
  onResetFilters: () => void
  onAddOperation: () => void
  onSelectOperation: (operation: Operation) => void
}) {
  const feed = useOperationsFeed(group.id, query)

  if (feed.state.status === 'loading' && !feed.refreshing) return <SkeletonRows count={FEED_SKELETON_ROWS} label={strings.operationsLoading} />
  if (feed.state.status === 'error') return <LoadError message={feed.state.message} onRetry={feed.reload} />
  if (feed.items.length === 0 && !feed.refreshing) {
    return filtered
      ? (
        <StateView icon={strings.operationsEmptyIcon} title={strings.operationsEmptyTitle} body={strings.operationsEmptyHint}>
          <Button variant="secondary" size="small" onClick={onResetFilters}>{strings.resetFilters}</Button>
        </StateView>
      )
      : (
        <StateView icon={strings.operationsEmptyIcon} title={strings.operationsBlankTitle} body={strings.operationsBlankHint}>
          <Button variant="secondary" size="small" onClick={onAddOperation}>{strings.addFirstOperation}</Button>
        </StateView>
      )
  }
  return (
    <section className="flex flex-col gap-2.5 [transition:opacity_var(--appear)] aria-busy:pointer-events-none aria-busy:opacity-45" {...tourTarget('operations-feed')} aria-busy={feed.refreshing}>
      {feed.totals && <SearchTotals totals={feed.totals} group={group} language={me.language} />}
      <OperationDays operations={feed.items} group={group} language={me.language} userId={me.userId} actions={actions} onSelect={onSelectOperation} />
      {feed.loadMoreFailed && <p className={ERROR_TEXT} role="alert">{strings.loadMoreFailed}</p>}
      {feed.refreshing ? null : feed.hasMore
        ? (
          <Button variant="secondary" size="small" disabled={feed.loadingMore} onClick={feed.loadMore}>
            {feed.loadingMore ? strings.loading : strings.loadMore}
          </Button>
        )
        : <p className={cn(CAPTION, "flex items-center gap-3 px-1 py-2.5 before:h-0.5 before:grow before:rounded-[1px] before:shadow-glass-well before:content-[''] after:h-0.5 after:grow after:rounded-[1px] after:shadow-glass-well after:content-['']")}>{strings.operationsEnd}</p>}
    </section>
  )
}

function SearchField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <label className={SEARCH_FIELD} {...tourTarget('operations-search')}>
      <SearchIcon />
      <input
        className={SEARCH_INPUT}
        type="search"
        enterKeyHint="search"
        aria-label={strings.operationsSearchLabel}
        placeholder={strings.operationsSearchPlaceholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {value && <button type="button" className={SEARCH_CLEAR} aria-label={strings.clearSearch} onClick={() => onChange('')}><CloseIcon /></button>}
    </label>
  )
}

function MemberFilter({ groupId, value, onChange }: { groupId: string; value: number | null; onChange: (creatorId: number | null) => void }) {
  const members = useMembers(groupId)
  if (members.state.status !== 'ready' || members.state.data.length < 2) return null
  return (
    <ChipSelect
      label={strings.memberFilterLabel}
      icon={<UserIcon />}
      value={value === null ? ALL_MEMBERS : String(value)}
      options={[
        { value: ALL_MEMBERS, label: strings.allMembers },
        ...members.state.data.map((member) => ({ value: String(member.userId), label: member.name })),
      ]}
      onChange={(next) => onChange(next ? Number(next) : null)}
    />
  )
}

function SearchTotals({ totals, group, language }: { totals: OperationTotals; group: Group; language: string }) {
  const sums = [
    Number(totals.expense) > 0 ? formatSignedMoney('EXPENSE', totals.expense, group.currency, language) : null,
    Number(totals.income) > 0 ? formatSignedMoney('INCOME', totals.income, group.currency, language) : null,
  ].filter(Boolean)
  return (
    <p className={TOTALS_LINE}>
      <span>{strings.searchFound(totals.count)}</span>
      {sums.map((sum) => <span key={sum} className={cn(AMOUNT, 'text-text')}>{sum}</span>)}
    </p>
  )
}

# Before / after examples

Each pair: bad → good, one line why.

## 1. No pattern needed — single formatter (Kotlin)

```kotlin
interface AmountFormatter { fun format(amount: BigDecimal, currency: Currency): String }

@Component
class DefaultAmountFormatter : AmountFormatter {
    override fun format(amount: BigDecimal, currency: Currency) = "${formatNumber(amount)}${currency.symbol}"
}
```

```kotlin
fun formatAmount(amount: BigDecimal, currency: Currency): String = "${formatNumber(amount)}${currency.symbol}"
```

Why: one implementation, nothing to swap, Mockito is not needed for a pure function.

## 2. Thin controller (Kotlin)

```kotlin
@PostMapping
fun create(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: TagRequest): TagResponse {
    val group = groupRepository.findById(groupId).orElseThrow()
    if (!group.memberIds.contains(user.telegramUserId)) throw ResponseStatusException(HttpStatus.FORBIDDEN)
    if (request.name.isBlank() || request.name.length > 30) throw ResponseStatusException(HttpStatus.BAD_REQUEST, "bad name")
    val saved = tagRepository.save(TagEntity(name = request.name.trim(), groupId = groupId))
    return TagResponse(saved.id.toHexString(), saved.name)
}
```

```kotlin
@PostMapping
@ResponseStatus(HttpStatus.CREATED)
fun create(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: TagRequest): TagResponse {
    groupAccessGuard.requireMember(user, groupId)
    return tagResponseOf(tagService.create(groupId, requireName(request.name, MAX_TAG_NAME_LENGTH)))
}
```

Why: access, validation and error keys already exist (`GroupAccessGuard`, `web/input`, localized `ApiException`); the controller only wires them.

## 3. Behaviour on the enum instead of repeated `when` (Kotlin)

```kotlin
when (period) { DigestPeriod.DAY -> today; DigestPeriod.WEEK -> today.minusWeeks(1); DigestPeriod.MONTH -> today.minusMonths(1) }
// …same when in DigestService, DigestReply and DigestScheduler
```

```kotlin
enum class DigestPeriod(val since: (LocalDate) -> LocalDate) {
    DAY({ it }), WEEK({ it.minusWeeks(1) }), MONTH({ it.minusMonths(1) }),
}
```

Why: the rule lived in three places; a new period now changes one line.

## 4. Strategy justified — export formats (TypeScript)

```ts
function fileName(format: string) { return format === 'csv' ? 'operations.csv' : 'operations.xlsx' }
function mimeOf(format: string) { return format === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }
```

```ts
const EXPORT_FORMATS: Record<ExportFormat, { extension: string; mime: string }> = {
  csv: { extension: 'csv', mime: 'text/csv' },
  xlsx: { extension: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' },
}
```

Why: the format key selects several behaviours in several places; one map per format keeps them together.

## 5. Not a hook, not a context — local state is enough (TypeScript)

```tsx
const SheetOpenContext = createContext(false)
export function useSheetOpen() { return useContext(SheetOpenContext) }
```

```tsx
const [open, setOpen] = useState(false)
```

Why: only one component reads the value; context adds a provider, a hook and re-render scope for nothing.

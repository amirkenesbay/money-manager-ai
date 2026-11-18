# Patterns — when they earn their place

Load this only when you are about to add a pattern or a new layer. Rule: name the problem in one sentence first. If the sentence is "it might be needed later" or "it is cleaner", do not add the pattern.

## Already in this codebase (follow, don't reinvent)

| Pattern | Where | Problem it solves |
|---|---|---|
| Layered architecture | `core` (domain, repository, service) → `bot` / `web` → `app` | Telegram and HTTP change for different reasons than business rules; Gradle forbids wrong imports. |
| State machine | Chat Machinist dialogs (`MoneyManagerState`, transitions, replies) | Conversation steps with explicit allowed moves; replies mapped per state. |
| Domain events | `NewUserRegistered`, `OperationChanged`, `TimezoneChanged` | `core` must notify `bot` without depending on it. |
| Repository | Spring Data repos + `*RepositoryCustom/Impl` | Mongo queries behind one interface; custom queries in one place. |
| Factory (response) | `FinanceResponseFactory`, `MeResponseFactory`, `OperationDraftFactory` | Mapping domain → DTO reused by several endpoints. |
| Guard | `GroupAccessGuard`, `AiRequestGuard`, `web/input/*` | One place for access, quota and input rules at the trust boundary. |
| Sealed command | `BotCommand` + `GeminiFunction` | Typed result of NLP parsing; exhaustive `when` forces handling every command. |
| Strategy as lookup map | `Record<Variant, string>` style maps, `BUTTON VARIANTS/SIZES`, `CHIP` maps | Variants added without editing `if` chains. |
| Custom hook | `useAsync`, `useEntryAmount`, `useOperationMutations` | State + effects out of rendering components. |
| Adapter | `telegram/*` wrappers over the Telegram WebApp SDK, `*Api.ts` over `fetch` | Isolate an external API so components and tests don't touch it. |
| Lazy loading | `ui/lazyNamed.ts`, `main/SectionScreen.tsx`, `operation/calendarLoader.ts` | Keep the main bundle within budget. |

## Add only with a named problem

| Pattern | Justified when | Not justified when |
|---|---|---|
| Strategy / lookup map | the same key selects behaviour in **two or more places** (Kotlin: move it onto the enum as properties/lambdas; TS: one `Record` map); a Strategy *interface* only when each behaviour needs its own dependencies or beans | selection happens in one place — a Kotlin enum + one exhaustive `when` already is the strategy, and the compiler forces new variants to be handled |
| Interface / port | ≥2 implementations, or an external system needs a fake in tests that a mock can't cover | a single Spring `@Service` "for testability" — Mockito mocks classes |
| Factory | construction needs logic shared by ≥2 callers | a constructor or data class copy does it |
| Builder | many optional parts built in steps | Kotlin named/default args or a TS object literal suffice |
| Decorator | cross-cutting behaviour wraps an existing call (metrics: `geminiMetrics.timed`) | one extra line at the single call site |
| Observer / events | the producer must not know the consumer (module boundary, `core` → `bot`) | caller and callee are in the same module and always run together |
| Template method | avoid; prefer passing a function or composing small functions | — |
| CQRS | read model differs materially from write model and is costly to compute | reads and writes use the same document shape (almost everything here) |
| Hexagonal / ports & adapters | already approximated by modules; add a port only for a new external system (payment provider, new AI vendor) | wrapping internal services in ports |
| Event-driven / queues | work must survive restarts or run outside the request | a synchronous call that already finishes in time |
| Memoisation (`useMemo`, caches) | measured re-render or recompute cost | "might be slow" |

## Smells that ask for a pattern (and the smallest fix)

- Same `when`/`switch` over one enum in 3 files → move behaviour onto the enum (Kotlin) or a `Record` map (TS).
- Function with a boolean flag that changes behaviour → two functions.
- Class with fields used by disjoint method groups → split into two classes.
- Component with fetch + state machine + markup → hook(s) + presentational component.
- Long parameter list → parameter object or data class.

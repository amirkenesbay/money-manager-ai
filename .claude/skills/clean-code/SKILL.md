---
name: clean-code
description: Structure and design rules for every code change in Money Manager AI — Kotlin/Spring Boot backend (core, bot, web, app modules) and the React 19 + TypeScript + Tailwind Mini App (webapp/). Use whenever writing, changing, refactoring, fixing or reviewing code, choosing an abstraction or design pattern, or splitting a class, component or function. Works on top of the Ponytail plugin (minimal code). Not for product copy, design mockups, infra-only chat or non-technical questions.
---

# Clean code — Money Manager AI

Apply on every code change, backend and frontend, before writing and again before reporting.

## Rule sources and who wins

1. **`CLAUDE.md` (project contract)** — always wins. Hard rules from it are repeated below where they change the defaults.
2. **Ponytail** (plugin `ponytail@ponytail`, skill `ponytail`) — owns *how much* code to write: smallest complete change, reuse before writing, no speculative code, never cut validation, error handling, security or accessibility. Do not restate its rules; follow them. If the `ponytail` skill is not loaded in this session, load it with the Skill tool; if it is not installed, tell the owner (install steps in `references/install.md`).
3. **This skill** — owns *how the code is shaped*: priorities, names, boundaries, when a pattern is justified.
4. Area skills add detail: `frontend-code-review` (webapp review and Tailwind rules), `liquid-glass-design` (anything the user sees).

Conflicts: Ponytail wins on amount of code; this skill wins on structure; `CLAUDE.md` beats both. Known overrides:

| Topic | Ponytail / textbook | This project |
|---|---|---|
| Comments | one-line "why" comment, `shortcut:` comment | **no comments at all**; a known shortcut goes in the reply under "Skipped / risks" |
| Duplication | rule of three | **extract on the second copy** of a literal or near-identical block, in the same change (`CLAUDE.md` duplicate scan) |
| Literals | not covered | every meaningful string/number is a named constant; shared ones in `FormatHelpers.kt` / `*Styles.ts` / the owning enum |

## Priorities (higher wins on conflict)

1. **Correct and safe.** Money stays `BigDecimal` (backend) / decimal string from the API (frontend). Validate at trust boundaries: controllers (`web/input/*` helpers), Telegram `initData`, Gemini output, imported files. Errors never swallowed: user sees a localized message (`messages*.properties`, `strings.*`), logs keep the cause, nothing secret is logged.
2. **Minimal.** Ponytail rules. No option, interface, config flag, generic wrapper or extension point without a caller that needs it today.
3. **Readable.** Intent-revealing names, one level of abstraction per function, functions ~20 lines, components ~150–200 lines, explicit over clever, early returns over nesting, named constants instead of magic values.
4. **SOLID and DRY, applied with judgment.** Two copies of the same knowledge → one place. Code that only *looks* alike but changes for different reasons stays separate (coincidental duplication). An interface appears when there are two implementations or a real test seam, never for a single Spring bean "just in case".
5. **Patterns.** A design or architecture pattern only when it solves a problem you can name in one sentence. Catalogue with project examples: `references/patterns.md`.

## Before writing

1. Read the code you touch and its siblings. Follow the house way first: module boundaries (`core` sees no bot/Telegram; `web` sees no bot), layer split (dialog → service → repository; controller → service; component → hook → `*Api.ts`), naming, folder per feature.
2. Grep for an existing helper, constant, component or service (`FormatHelpers.kt`, `web/input/*`, `format.ts`, `ui/*`, `*Styles.ts`). Reuse it the way neighbours do.
3. List everything the change must reach: callers, tests, fixtures, i18n keys (ru/en/kk + default), mock API (`webapp/dev/mockApi.ts`), bot snapshot tests.
4. For any new abstraction or pattern ask: **"What breaks or gets harder if I don't add this?"** No concrete answer → don't add it.

## While writing

### Backend (Kotlin, Spring Boot, MongoDB)

- Controllers stay thin: access guard → input validation → one service call → response factory. No business rules in controllers, dialogs or replies.
- Services hold the logic, small and focused; `build*` returns data, `bot` renders it. `core` talks to `bot` only through Spring events.
- Constructor injection; `val`, immutable data classes, null-safety (`?.`, `?:`), `when` over `if` chains on sealed/enum types; exhaustive `when` on sealed classes.
- Errors: `ApiException` / `badRequest(KEY)` with an i18n key; never return raw exception text.
- Cross-module smart casts: copy to a local `val` first.
- New behaviour gets a test: service unit test or `MockMvc` controller test; bot text changes update `BotRenderingSnapshotTest`.

### Frontend (React 19, TypeScript, Tailwind v4)

- A component renders, a hook owns state and effects, `*Api.ts` talks to the network, pure helpers compute (`calc.ts`, `format.ts`).
- `strict` TypeScript, no `any`, discriminated unions for async state, `import type` for types, no floating promises.
- Styles: Tailwind utilities, shared strings as constants in `ui/textStyles.ts`, `ui/fieldStyles.ts`, `ui/rowStyles.ts`, `ui/styles.ts` or `<feature>Styles.ts`, composed with `cn()`; selectors use data attributes, never styling classes.
- Full checklist for webapp code: `frontend-code-review` skill.

### Both

- Names: nouns for data, verbs for actions, booleans read as questions (`isOwner`, `hasAccounts`). One word per concept across the codebase.
- ≤3 parameters, else a parameter object; no boolean flag that switches behaviour — split the function.
- Command–query separation; no hidden side effects in getters, formatters or render.
- Delete dead code you make dead; never leave commented-out code.
- Stay inside the task. Problems you notice elsewhere go to the reply as a list, not into the diff.

## Forbidden

- Over-engineering: layers, factories, generics or config for one caller.
- God object / god component (one class or file doing loading, state machine, rendering and formatting).
- Premature optimisation without a measurement (memoisation, caching, custom pools).
- Speculative generality: unused parameters, "for future" hooks, abstract base class with one child.
- Deep inheritance; prefer composition and small interfaces.
- Pattern for its own sake (Strategy for one branch, Builder for a 3-field data class, Observer where a direct call is clearer).
- Dead code, commented-out code, TODO stubs, comments of any kind (project rule).

## Self-check before handing over (all must pass)

1. Does it do exactly what was asked, including every caller, test, fixture and i18n key it touches?
2. Inputs validated at the boundary, errors surfaced as localized messages, no secrets or personal data logged?
3. Money arithmetic decimal-safe; dates in the user's time zone where it matters?
4. Could any added file, class, parameter or option be removed without losing a requirement?
5. Every new abstraction or pattern: can I state the problem it solves in one sentence?
6. Did I reuse existing helpers/constants instead of writing new ones (grep done)?
7. No literal repeated twice, no near-identical block left (re-read the diff hunk by hunk)?
8. Names reveal intent; functions small; no flag arguments; no comments?
9. Module and layer boundaries respected (`core` ↛ `bot`, controllers thin, components don't fetch)?
10. Tests for new non-trivial logic; gates green (`./gradlew test` on JDK 21; in `webapp/`: tsc, oxlint, vitest, build)?
11. Deliberate trade-offs and anything skipped are written in the reply's last lines.

## Examples

Short ones here; longer before/after pairs in `references/examples.md`.

**1. Pattern not needed (Kotlin).**
Bad: `interface CurrencyFormatter` + `DefaultCurrencyFormatter` + Spring bean + factory, for one way to format an amount.
Good: one function, `formatAmount(amount, currency)` in `core/.../domain/text/Money.kt`.
Why: one implementation, no test seam needed; the interface only adds indirection.

**2. Duplication on the second copy (Kotlin).**
Bad: `LoanController` and `DebtController` each check `amount.signum() <= 0` and build the same error key.
Good: shared `requirePositive(amount)` in `web/input`.
Why: same knowledge (what a valid amount is) in two places; the project extracts at two.

**3. Component doing everything (TypeScript).**
Bad: a 400-line screen that fetches, holds a form state machine and renders.
Good: `useEntryAmount` / `useEntryAccount` hooks + a component that renders.
Why: separate reasons to change → separate units (SRP).

**4. Pattern justified (TypeScript).**
Bad: `if (kind === 'csv') … else if (kind === 'xlsx') …` repeated in export, preview and file-name code (selection in several places).
Good: `Record<ExportFormat, { mime, extension, serialize }>` map.
Why: one place per format (Strategy as a lookup table, open/closed). With a single selection site, a Kotlin exhaustive `when` is enough — see `references/patterns.md`.

## Reply ending

End every coding reply with one or two lines: what was skipped or not checked, deliberate trade-offs, and any risk the owner must know (Ponytail rule).

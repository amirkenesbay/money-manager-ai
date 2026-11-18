---
name: frontend-code-review
description: Review rules for the Mini App frontend (webapp/, React 19 + TypeScript + Tailwind v4 + motion + dnd-kit). Use for any frontend code review, "проверь фронт", "код ревью", before committing webapp changes, and after a refactor or Tailwind migration step.
---

# Frontend code review — Money Manager AI webapp

Senior review of `webapp/src`. Review only, change nothing until the owner agrees, unless the request says "fix".
Combines: project CLAUDE.md (hard contract), Clean Code (Robert C. Martin), SOLID/DRY/KISS/YAGNI, React and TypeScript community conventions, Tailwind v4 design-system practice, WCAG 2.2 AA, Liquid Glass skill (`.claude/skills/liquid-glass-design`).

Sources this skill is distilled from:
- https://github.com/finfin/awesome-frontend-skills (catalogue)
- https://github.com/awesome-skills/code-review-skill (process, severity tags, `reference/react.md`, `reference/typescript.md`)
- https://github.com/sanyuan0704/sanyuan-skills `code-review-expert` (P0–P3, SOLID, removal plan, security)
- https://github.com/vercel-labs/agent-skills `react-best-practices` (re-render, effects, bundle rules)
- https://github.com/wshobson/agents `tailwind-design-system` (Tailwind v4 `@theme`, token layering)
- https://github.com/addyosmani/web-quality-skills, `frontend-ui-engineering` (a11y, Core Web Vitals)
- Robert C. Martin, *Clean Code* (names, functions, comments, formatting, error handling, boundaries)

## Process

1. **Scope.** `git status`, `git diff --stat`, then the diff. Big diff (>500 lines): review by folder in batches. Note critical paths: money math, saving operations, auth (`initData`), drag-and-drop, keyboard/pad entry.
2. **Run the gates first** (inside `webapp/`): `npx tsc --noEmit -p tsconfig.app.json`, `npx oxlint src`, `npx vitest run`, `npx vite build`. A red gate is a P0 finding.
3. **High level:** architecture, module boundaries, file placement, duplication across features.
4. **Line by line** with the checklists below.
5. **Verify before reporting:** every finding gets a concrete failure scenario (input → wrong output) or a precise rule it breaks. Drop anything you cannot back.
6. **Report** grouped by severity, file:line, one line each, then a removal plan (dead code) and what was not checked.

### Severity

| Level | Meaning | Action |
|---|---|---|
| P0 | Bug, data loss, security hole, broken build/test, wrong money | Block |
| P1 | Logic error, a11y blocker, major SOLID/DRY breach, perf regression, broken visual parity | Fix before merge |
| P2 | Code smell, maintainability, minor convention breach | Fix now or ticket |
| P3 | Naming/style nit | Optional |

## Clean Code (Martin) — applied to TS/React

- **Names** reveal intent, pronounceable, searchable, no noise words (`data`, `info`, `item2`), no abbreviations except domain ones (`id`, `url`). Booleans read as questions: `isOpen`, `hasAccounts`, `canDelete`. Handlers `onX` (props) / verbs inside (`save`, `pick`). One word per concept across the codebase (`fetch` for API, not mixed `get/load/fetch`).
- **Functions** small (~20 lines), do one thing, one level of abstraction, ≤3 params (else an object), no flag arguments that switch behaviour (split the function), no hidden side effects, command–query separation.
- **Components** are functions too: one responsibility, ~150–200 lines max; extract sub-components and hooks when a file mixes data loading, state machine and markup.
- **No comments at all** (project rule). Rename/extract instead. No commented-out code.
- **No magic literals** (project rule): meaningful strings/numbers go to named `const` (file-local) or a shared module. Tailwind utility strings are exempt, but repeated ones become a named constant (`*Styles.ts`).
- **DRY:** two near-identical blocks = extract now. Grep before adding a helper; reuse `format.ts`, `ui/*`, `*Styles.ts`.
- **KISS/YAGNI:** no speculative props, generic wrappers or config for one caller; no single-line forwarders.
- **Error handling:** never swallow (`catch {}` must surface a message or a deliberate fallback); user sees `strings.*`, not raw errors. Early returns over nesting.
- **Boundaries:** API calls only in `*Api.ts` / `api/`; components never build URLs or parse raw JSON.

## SOLID in React

- **S:** a component renders, a hook owns state/effects, an `*Api.ts` talks to the network, pure helpers (`calc.ts`, `format.ts`) compute. Flag files doing two of these.
- **O:** variants via maps (`Record<Variant, string>`) or props, not `if` chains edited per new case.
- **L:** components accepting `className`/rest props keep native behaviour (`type="button"` default, forward `aria-*`).
- **I:** small prop interfaces; don't pass a whole `me`/`group` when a leaf uses one field.
- **D:** leaves depend on props/callbacks, not global singletons; Telegram SDK only through `telegram/*`.

## React conventions

- Files: component `PascalCase.tsx`, hook `useThing.ts`, helpers `camelCase.ts`, styles `featureStyles.ts`, tests `*.test.tsx` beside the file. Folders by feature (`operation/`, `accounts/`), shared UI in `ui/`.
- Fast refresh: a `.tsx` exports components only; constants/helpers live in `.ts` (oxlint `only-export-components`).
- Hooks at top level; complete dependency arrays; cleanup for timers, listeners, subscriptions; `AbortController` for fetches.
- No `useEffect` to derive state or react to events; compute in render or in the handler.
- No components defined inside components; no index `key` for reorderable lists.
- Memoize only with evidence. Local state first; derived values over duplicated state.
- One engine each: `motion` (animation, `ROW_MOTION`), `ui/Sheet`, dnd-kit.
- Conditional render with ternary when the left side can be `0`/`''`.

## TypeScript conventions

- `strict`; no `any` (use `unknown` + narrowing), no `@ts-ignore`, `as` only for DOM/CSS-variable casts.
- Discriminated unions for async state, exhaustive `switch`.
- `import type` for types. `readonly` inputs; never mutate props/arguments.
- No floating promises: `await`, `.catch`, or explicit `void`.
- Money stays decimal-safe as the API returns it; formatting only via `format.ts`.

## Tailwind v4 conventions (this repo)

- Layers: `src/tailwind.css` imports Tailwind theme, preflight (on), `styles/tokens.css` and `styles/base.css` into `@layer base`; the only component classes left are `glass`/`pressable` in `ui/components.css`, `liquid-kick-*` in `ui/liquid.css`, `moment*` and driver.js overrides in `onboarding/tour.css` (`@layer components`); everything else is utilities. Global rules (reduced-motion kill switch, view transitions, `react-modal-sheet-root`) live in `styles/base.css`, keyframes in `src/tailwind.css`. Preflight resets are re-tuned only in `styles/base.css` (input padding/line-height, inline `svg`).
- Tokens: CSS variables in `styles/tokens.css` (light + `[data-theme='dark']`) → `@theme inline` in `src/tailwind.css`. Use semantic utilities (`bg-glass`, `text-muted`, `rounded-card`, `p-gutter`, `font-num`, `text-sm`). No raw hex/rgba in JSX when a token exists; default palette is reset on purpose.
- Utility used by 2+ places → `@utility` in `tailwind.css` (`backdrop-glass`, `press-well` for the pressed shadow next to `pressable`, `row-divider` + `[--divider-inset:…]` for list separators, `sheen`, `mask-ring`…). Shared class strings live in `ui/styles.ts` or a feature `*Styles.ts`.
- State hooks for selectors are data attributes (`data-entry`, `data-pinned`, `data-lifted`, `data-drag-row`, `data-drop-over`, `data-slot="button"`, `data-tone`), never marker classes. Multi-property primitives screens must override (`glass`, `pressable`) stay component classes in `ui/components.css` (`@layer components`).
- Class strings are **complete literals** (Tailwind scans text). Never interpolate parts of a class (`${x}:hidden`). Compose with `cn()` (`ui/cn.ts`, clsx + tailwind-merge configured for our tokens).
- Repeated class strings → named constant in `*Styles.ts`; variants as `Record<Variant, string>` maps. Shared text styles live in `ui/textStyles.ts` (`TITLE`, `SHEET_TITLE`, `CAPTION`, `HINT`, `AMOUNT`, `ERROR_TEXT`…), form fields in `ui/fieldStyles.ts` (`TEXT_FIELD`, `FIELD_LABEL`, `AMOUNT_FIELD`, `SEARCH_FIELD`…), surfaces and buttons in `ui/styles.ts` (`CARD`, `WELL`, `LINK_BUTTON`, `ROUND_BUTTON`…). Never re-add `caption`/`card`/`text-field`-style global classes; combine constants with `cn(CONST, 'overrides')` so tailwind-merge resolves conflicts.
- Arbitrary values only when no token fits; `[&_child]:` variants mainly for library-rendered children; prefer `group-*`, `aria-*`, `data-*` variants over JS class toggles.
- Tests and scripts query roles/labels/data-attributes, never styling classes. Selectors that hide or style children use data attributes (`[&_[data-secret]]`, `data-slot="back"`), never a styling class.
- `motion-reduce:` fallback for every animation/transition; keyframes in `tailwind.css`.
- Height variants `short:` (≤760px) / `shorter:` (≤700px) instead of ad-hoc media queries.
- Migrating legacy CSS: preserve the **effective** cascade (screen CSS loaded before `index.css`, so equal-specificity `index.css` rules won; `glass` overrides screen background/shadow/position). Prove parity with pixel diffs.

## Accessibility (WCAG 2.2 AA)

- Real elements: `<button type="button">` for actions, `<a>` for navigation, labels for inputs and icon-only buttons.
- Touch targets ≥44px (`size-touch`), ≥8px apart; visible `:focus-visible`.
- Contrast ≥4.5:1 in both themes; colour never the only signal.
- `role="status"`/`aria-busy` for async status; dialogs via `ui/Sheet`.
- `prefers-reduced-motion` respected.

## Performance

- No heavy dependency without lazy loading: `three/` engine, rare screens via `lazyNamed` (`ui/lazyNamed.ts`, `main/SectionScreen.tsx`), calendar via `operation/calendarLoader.ts`. Main chunk budget ≈ 530 kB (165 kB gzip; raised 2026-11-18 when styles moved from CSS into class strings); check `vite build` sizes.
- Parallel independent requests, abort stale ones, `useAsync` cache keys.
- Gestures: read-then-write, `requestAnimationFrame`, passive listeners. Animate only `transform`/`opacity`; never `transition: all`.

## Security

- No `dangerouslySetInnerHTML`; external links via `openExternalLink`; never log `initData`, tokens or personal data.

## Tests

- Testing Library `*ByRole`/`ByLabelText`; behaviour, not classes; `userEvent` for new tests.
- New money logic or parser branch → unit test.

## Output template

```
Verdict: approve | request changes | comment
Gates: tsc · oxlint · vitest N/N · build
P0  file:line — problem. Fix.
P1 …
P2 …
P3 …
Removal plan: dead files/exports, safe now vs later.
Not checked: …
```

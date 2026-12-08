---
name: liquid-glass-design
description: Design rules for every Mini App screen, mockup or UI change in Money Manager AI — Liquid Glass style, anti-AI-slop floor (Hallmark) and UI/UX checks (ui-ux-pro-max). Use whenever a feature adds or changes anything the user sees in the Mini App (webapp/), a Telegram widget card, or a design mockup, including "дорисуй", "редизайн", "новый экран", "макет".
---

# Liquid Glass design for Money Manager AI

Every new or changed screen is proposed in Liquid Glass first. Do not fall back to the old neumorphic look (`--raise-*`, `--inset-*` shadows) for new work.

## Sources — read the relevant ones before designing

Liquid Glass (the look):
- https://liquidglassdesign.com/
- https://developer.apple.com/documentation/technologyoverviews/liquid-glass
- https://github.com/archisvaze/liquid-glass
- https://github.com/ybouane/liquidglass
- https://github.com/rdev/liquid-glass-react
- https://github.com/shayann07/liquidglass
- https://github.com/Appllama/liquid-glass-screens
- https://github.com/nikdelvin/liquid-glass
- https://github.com/naughtyduk/liquidGL
- https://github.com/callstack/liquid-glass

Liquid Glass motion (how things move, merge and morph — owner's list, 2026-11-14):
- https://liquidglassdesign.com/video
- https://github.com/GetStream/awesome-liquid-glass
- https://uppbeat.io/motion-graphics/category/animations/liquid-glass-animations
- https://dribbble.com/search/liquid-glass
- https://dribbble.com/tags/liquid-glass-effect
- https://webflow.com/made-in-webflow/website/liquid-glass-animation
- https://www.figma.com/community/file/1673794182572453046/liquid-glass-toggle-animation
- https://elements.envato.com/video-templates/liquid+glass+effect
- https://artlist.io/video-templates/liquid-glass-motion-kit/1000070
- https://www.toolsformotion.com/liquid-glass
- https://www.pinterest.com/ideas/liquid-glass-animation/957010978368/
- https://pub.dev/packages/liquid_glass_animation
- https://lottiefiles.com/free-animations/liquid-glass
- https://bentomotion.gumroad.com/l/glass-ae

Video/After Effects/Lottie sources are references for timing and shape behaviour only; we rebuild the motion with `motion` springs and CSS, never ship their video or paid assets.

Anti-AI-slop floor: https://github.com/nutlope/hallmark (`skills/hallmark/SKILL.md`, `references/gates.md`, `references/microinteractions.md`).

UI/UX checks: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill (`.claude/skills/ui-ux-pro-max/SKILL.md`, `references/quick-reference.md`, `references/pro-rules.md`, `data/products.csv` row "Personal Finance Tracker").

Design-quality skills (owner's list, 2026-11-18). References: open the one that fits the task, take the rule, restyle it in our Liquid Glass tokens and Tailwind. Do not install them into the repo or copy their look without the owner's say-so; where they disagree with this skill or `CLAUDE.md`, ours wins.

| Source | Open it when | Take |
|---|---|---|
| Anti UI Slop — https://uizze.com | judging whether a screen looks generic | good-vs-slop web and mobile references |
| Impeccable — https://impeccable.style | polishing or auditing a finished screen | its `polish` / `audit` / `typeset` / `distill` checklists and AI-slop patterns |
| Taste Skill — https://github.com/Leonxlnx/taste-skill | choosing type pairing or palette for a new surface | taste principles only; its landing-page rules (photos, one section per screen, shaders) do not apply to the Mini App |
| Emil Kowalski — https://github.com/emilkowalski/skills (`emil-design-eng`, `animate`, `gestures`, `mobile-native`, `review-animations`, `animation-performance`) | any animation, gesture, drag or sheet | easing per enter/exit, interruptible springs, gesture thresholds, shadows over hard borders, motion performance |
| Vercel Web Interface Guidelines — https://github.com/vercel-labs/agent-skills (`web-design-guidelines`) | forms, focus, keyboard, loading and empty states | interaction and accessibility rules |
| Anthropic Frontend Design — https://github.com/anthropics/skills (`frontend-design`) | starting a new screen from scratch | intentional aesthetic direction, avoiding default-looking UI |
| Hallmark — https://github.com/nutlope/hallmark | every change (floor below) | gates, microinteractions |
| Make Interfaces Feel Better — https://github.com/jakubkrehel/make-interfaces-feel-better | final pass before reporting | optical alignment, concentric radii, hit areas, icon and type details, hover/press states |
| UI UX Pro Max — https://github.com/nextlevelbuilder/ui-ux-pro-max-skill | UX checks (floor below) | quick reference, pro rules, finance product row |
| Stageshow (Benji Taylor) — https://github.com/benjitaylor/skills (`stageshow`) | building canvas mockups or a feature demo | composition and motion for product stills, cursor demos, self-review by recording |
| Awesome DESIGN.md (VoltAgent) — https://github.com/VoltAgent/awesome-design-md (`design-md/<site>/DESIGN.md`, 130+ real sites) | judging a pattern against how a mature product does it; writing our own `DESIGN.md` | the Do's and Don'ts and component-state sections of `apple`, `revolut`, `wise`, `mercury`, `ramp`, `linear` (e.g. one accent only, `scale(0.95)` press everywhere, one radius grammar, no decorative shadows). Learn the rule, never copy another brand's palette or type |
| OpenUI (Thesys) — https://github.com/thesysdev/openui | designing AI answers that render as UI (ask screen `AnswerView`, voice result cards) | how generated UI is constrained to a known component set and streamed progressively; we keep our own components and API, do not install it |

Anti-slop pass on a mockup (owner, 2026-12-07): before showing a canvas board, check it against Hallmark `gates.md` § 4 and fix what fails. The ones our mockups hit: card inside a card (4, Floor) — prefer separate glass rows over a row nested in a glass list card; coloured glow shadows (29) — only the approved green primary keeps its glow, destructive red never glows; pure `#fff`/`#000` (7a) — use a tinted on-colour token.

Fetch raw files with `curl -sL https://raw.githubusercontent.com/<owner>/<repo>/main/<path>` into the scratchpad when a rule needs checking. Reference mockups: https://claude.ai/artifact/JdsZtRZNubyP3FDpcQwCqd (approved home, More, entry screen 4, all screens, light and dark).

## The material (what the owner approved)

- Colour blobs behind the glass are part of the style: 2–3 large blurred circles (green, blue, amber) on a near-flat ground, slow drift, still under `prefers-reduced-motion`. Never remove them to "simplify" — the owner rejected a flat version.
- Glass surface: translucent fill + `backdrop-filter: blur(22px) saturate(1.8)` + 1px bright top rim + soft bottom rim + gradient edge + soft shadow. Light ground `#e9efec`, dark ground `#070c0b`; tokens `--glass-*` and `--blob-*` in `webapp/src/index.css`.
- Primary action = tinted green glass (translucent green, white text, top highlight, green glow), never a flat opaque fill. One primary per screen.
- Glass goes on controls and containers (bars, chips, cards, keys, tab bar). Text and numbers sit on it with ≥4.5:1 contrast in both themes; check dark separately.
- Icons are glass too: a coloured back shape (`--t`, category colour) plus a frosted white front shape in a glass tile/circle. Monochrome stroke glyphs only for the tab bar and small utility controls. No emoji as icons.
- CSS-only glass. SVG displacement / WebGL refraction (liquidGL, liquid-glass-react) does not work in Telegram iOS WebKit — only as an optional Android/Chromium enhancement.

## Motion is liquid too (owner, 2026-11-13)

Liquid Glass = жидкое стекло, and the animation must feel like liquid glass, not only the surfaces.
- Objects flow into each other: when a component appears from or touches another (chip → sheet, pill → card, drag ghost → drop target, active tab pill, segmented thumb), it stretches, merges and separates like a drop (gooey/metaball feel), not a hard fade or slide.
- Shared shapes morph: use `motion` `layoutId` so a button grows into its sheet/card and shrinks back; the selection pill slides with squash-and-stretch along the direction of travel.
- Contact reads as surface tension: on hover/drop/press a target bulges slightly toward the incoming object; on release the shape settles with a soft spring overshoot (no linear easing).
- Light moves with the liquid: the rim highlight and refraction shift as the shape moves.
- In code: `ui/liquid.ts` (`LIQUID_SPRING` for overshoot springs, `LIQUID_TWEEN` for sheets, `useLiquidKick(value)` returns a class that replays the squash when the value changes) and `ui/liquid.css` (`liquid-kick-a/b` squash via the CSS `scale` property so it composes with motion's `transform`, liquid press release, drop-target bulge). Tour lens: `onboarding/liquidLens.ts`. Never animate `scale` inside an element that a library measures for positioning (driver.js popover) — use `clip-path` there.
- Implementation: CSS/`motion` springs, scale/borderRadius morphs, SVG goo filter only as a Chromium enhancement (Telegram iOS WebKit fallback = spring morph without the filter). `prefers-reduced-motion`: plain crossfade.

## UX rules the owner set

- Thumb zone: frequent taps live in the bottom half (type, date, group, currency, comment chips above the keypad; sheets slide up from the bottom). The top is for reading (balance, amount).
- Hide what is rare until asked (progressive disclosure): currency conversion is off until the ⇆ toggle; comment field appears on ✎.
- Calculator keypad is mandatory on amount entry, iOS-like layout (`С ÷ × −` / tall `+` / `000 0 , ⌫`), comma for decimals.
- Copy: short, plain, gender-neutral Russian; no explanation paragraphs, no eyebrow labels, no tracked caps, no middle-dot meta strings.
- Show several variants of differing boldness when asked for options; do not copy a reference screenshot one-to-one.

## Floor (Hallmark + ui-ux-pro-max), every change

1. Colours and fonts through tokens; light and dark designed together.
2. Touch targets ≥44px, ≥8px apart; press feedback (scale ~0.95, ≤150ms), never `transition: all`, animate only transform/opacity.
3. Visible `:focus-visible`; `aria-label` on icon-only buttons; real `<button>`/`<input>`.
4. `prefers-reduced-motion` fallback for every animation.
5. No invented facts in product copy; tabular numerals for money.
6. One primary action per screen; hierarchy by size and spacing, not colour alone.
7. Every data region has loading, empty, error and full states.

## Workflow

1. Before code, describe the screen in one short list and, for anything non-trivial, draw it on the design canvas (link above) in both themes.
2. Implement in `webapp/` reusing the glass tokens; scope new glass styles so untouched screens keep working.
3. Build each screen from the mockup markup, not by restyling old components. Screenshot it yourself before reporting: `npm run dev:mock -- --port 5199`, launch URL from `BOT_TOKEN=123456:ANY DEV_APP_URL=http://localhost:5199/ npm run -s dev:launch-url`, headless Chromium from `webapp/e2e/node_modules/playwright-core` at 390×844, light and dark (`data-theme="dark"` on `<html>`). Compare with the canvas, fix, re-shoot.
4. Run `npx tsc --noEmit -p tsconfig.app.json`, `npx vitest run`, `npx oxlint src` in `webapp/`.
5. Never commit or merge to `master` without the owner saying so; test on the test bot (@money_manager_ai_test_bot), never the production bot.

## Ready components first (do not hand-roll)

Before writing any interaction or animation by hand, take a ready, maintained component. Hand-written gestures are allowed only where no library fits (then say why in the report).

Installed in `webapp/` (plain CSS, no Tailwind — style through our `--glass-*` tokens):
- **Animation:** `motion` (`motion/react`): `AnimatePresence` for enter/exit of list rows and sheets, `layout`/`layoutId` for shared transitions, `drag` for horizontal swipes, `MotionConfig reducedMotion="user"` is set at the root.
- **Drag and drop:** `@dnd-kit/core` + `@dnd-kit/sortable` + `@dnd-kit/utilities` + `@dnd-kit/modifiers`. Long-press items use `useHoldSensors`; lists with a grip handle use `useHandleSensors` (pointer + keyboard: Space, arrows, Space). Use `ui/dnd.ts` (`useHoldSensors` = long press on touch and mouse, `DROP_ANIMATION`, `DND_MEASURING`, `useDragClickGuard`). Drop targets via `useDroppable` (`isOver` → highlight), ghost via `DragOverlay`, reorder via `SortableContext`. Never detect drops with `elementsFromPoint`/DOM attributes.
- **Bottom sheets:** `react-modal-sheet` (motion-based) behind our `ui/Sheet` API (`detent="content"`, `unstyled`, glass via `.sheet`). Tests replace it with `src/test/modalSheetMock.tsx` (jsdom cannot measure height). `vaul` is unmaintained — do not add it.
- **Money numbers:** `@number-flow/react` via `ui/MoneyFlow` (rolling digits, our money format, remembers the last value per `memoryKey`). Tests replace it with `src/test/numberFlowMock.tsx` (web component does not run in jsdom).
- **Toasts:** `sonner` behind `useToast().show/hide` and `<IslandToaster />` (island look kept, swipe away, stacking).
- **Calendar:** `react-day-picker` in `operation/Calendar.tsx` (ru/kk/en locales, glass day buttons, full-date labels).
- **Onboarding tour:** `driver.js` inside `onboarding/SpotlightTour.tsx` (highlight, placement, scroll, Esc); finish goes through one `end()` — never rely on `onDestroyed`. In jsdom click tour buttons with `fireEvent`, not `userEvent` (driver blocks pointerdown).
- **Segmented / Switch / SlideToConfirm:** `motion` (`layoutId` pill, `layout` knob, `drag` thumb).
- **Confetti:** `canvas-confetti` via `ui/celebrate.ts` (`burstConfetti`).
- **List rows:** wrap lists in `AnimatePresence initial={false}` and spread `ROW_MOTION` from `ui/motion.ts` on each row (enter, exit with height collapse, layout shift).
- **Swipes:** `ui/SwipeRow` (operations list: full swipe = action) and `ui/SwipeReveal` (swipe opens buttons) are built on `motion` drag; the decision lives in `ui/swipeOutcome.ts` so it can be unit-tested (jsdom does not run motion drag).

Hand-written on purpose (do not replace without a reason): `ManualFab` (free positioning + quick-category fan; drops on cards via `ui/dropTargets.ts`), `HoldButton` (simple), report charts in `reports/charts.tsx` (one ring and bars; chart libraries are heavy), `EmojiPicker` (our ru/kk search words), the chart scrubbing in `HomeHero`, `useHorizontalSwipe` (one threshold, no physics).

Copy-paste sources (port to our CSS tokens, keep only what the mockup needs):
- https://reactbits.dev — has plain-CSS variants; micro-interactions, animated lists, counters.
- https://animate-ui.com — motion + Radix/Base UI primitives (tabs, switch, checkbox, sliding number, toast).
- https://ui.aceternity.com, https://ui.watermelon.sh/animated-components, https://ui.spectrumhq.in, https://uselayouts.com, https://www.obsidianui.dev, https://github.com/sanjay10985/animated-react-collection — Tailwind-based; ideas and motion recipes only, port by hand.
- https://www.untitledui.com/react/components, https://heroui.com, https://mui.com — own design systems; reference for states and a11y only, never install (they fight Liquid Glass and pull Tailwind/Emotion).

Rules:
1. Pick the library piece, then restyle it with glass tokens; do not copy a library's default look.
2. One drag system (dnd-kit) for every drag-and-drop; one sheet (`ui/Sheet`); one animation engine (`motion`).
3. Every gesture keeps a visible alternative (button, swipe action, menu) and a `prefers-reduced-motion` fallback.
4. Test touch, not only mouse: Playwright with `hasTouch` / CDP touch events before reporting.

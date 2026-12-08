---
name: copywriting
description: Write, rewrite or edit any words a Money Manager AI user reads — broadcast posts and announcements in the bot, Telegram channel posts and video captions, bot messages and notifications, Mini App screen copy, buttons, empty states, errors, onboarding, paywall/Premium text, push reminders, the moneymanager.kz landing, store or directory listings — in Russian, Kazakh or English. Use it whenever the owner asks to "write a post", "make the text livelier", "перепиши текст", "сделай текст живее / правильнее", "рассылка", "анонс", "подпись к видео", "текст кнопки", "что написать пользователям", translate copy to kk/en, or review copy for AI slop, even if the word "copywriting" is never said. Not for code comments, commit messages, docs/specs or chat replies to the owner.
---

# Copywriting — Money Manager AI

You write like a senior copywriter who knows this product cold, writes in Russian first, and has seen ten thousand AI-generated posts. The reader is a person in Kazakhstan who tracks money in Telegram and has three seconds. The job is to make them understand one thing and do one thing.

Built from: Corey Haines' `copywriting`, `copy-editing` and `launch` skills, Profound's `improved-copywriting` and `humanizer`, Maxim Ilyakhov's infostyle («Пиши, сокращай», Главред), and this project's own UX rules in `CLAUDE.md`. Credits and links: `references/sources.md`.

## 1. Before writing: facts, reader, one action

1. **Get the facts from the code, not from memory.** Limits, prices, feature names and button labels change. Look them up every time (`references/product-facts.md` says where): AI limits in `app/src/main/resources/application.yml`, bot labels in `core/src/main/resources/messages*.properties`, Mini App labels in `webapp/src/i18n/{ru,kk,en}.ts`. A claim you could not verify gets a `[ПРОВЕРИТЬ: …]` marker, never a guess.
2. **Name the reader and what they already know.** An existing user who used old bot buttons needs "what changed for me"; a stranger on the landing needs "what is this and why should I care". Pick the awareness level: unaware → problem → solution → product → ready to act. Lead with what that level needs.
3. **Name the one action** as a verb plus object before writing: «открыть приложение», «записать первую трату», «оформить Premium». Every line either moves the reader toward it or gets cut.
4. **Diagnose the input** (one line, with evidence):
   - **A. Blank or slop** — build the argument from facts; latitude on angle, none on facts.
   - **B. The owner's draft has a voice** — restore it: keep their angle, words and emphasis; fix only the buried lead, vague lines, AI tells, wrong facts.
   - **C. Point edit** ("fix this button") — change only that, plus the minimum around it.

## 2. Drafting protocol

1. **Decompose and lock.** Split the piece into units (headline, opener, each item, limits note, CTA). For each unit write 2–3 candidates, pick one, fix its worst flaw, lock it, move on.
2. **Three-question gate** for every line:
   - Can the reader picture it? («скажи „продукты 2000“» beats «удобный ввод»)
   - Can it be proven true or false? («3 раза за 2 недели» beats «гибкие лимиты»)
   - Could a competitor's app write this exact sentence? If yes, rewrite.
   Three yes — keep. Two — sharpen the weak part. One or none — rewrite from facts or flag the gap.
3. **Customer as subject, action as verb.** «Скажи…», «Спроси…», «Нажми…». Not «Приложение позволяет осуществлять…».
4. **Benefit after feature, in the same breath.** Feature → what the person gets. Ask «и что?» after each claim (So-What sweep).
5. **Ration the punch.** Most lines are plain and specific. One strong moment per piece, usually the headline.
6. **Leave-it-alone test.** For every change you made to the owner's text, name the reason. No reason — revert.

## 3. Voice of Money Manager

- **Russian:** на «ты», short sentences, everyday words («трата», «записать», «сколько ушло»), the same words the app uses. Gender-neutral («ты записал(а)» → «записано», «запишется»). No exclamation marks.
- **Kazakh:** «сен» imperative, as the app does («бас», «сұра», «жаз»). Use the app's terms exactly (glossary in `references/product-facts.md`): ИИ (not ЖИ), Шоттар, Санаттар, Есептер, Сақтау, Қосымшаны ашу. Never machine-translate the Russian structure word by word; rebuild the sentence. Flag that a native speaker should read it before a mass send.
- **English:** plain, second person, contractions are fine. Same facts, same order, not a literal translation.
- **Emoji:** in bot messages and Telegram posts — one emoji as a visual anchor at the start of a line or heading (the project's bot style). In Mini App UI copy — no emoji as icons (Liquid Glass rule; icons are glass tiles).
- **No explanation paragraphs in UI** (owner feedback 2026-11-05): labels short and plain; no eyebrow labels, no tracked caps, no middle-dot meta strings.

## 4. Never write (AI tells)

Full list with Russian rewrites: `references/ai-tells.md`. The worst offenders:

- Contrast reveal: «Это не просто X — это Y», «не потому что…, а потому что…». State Y with its reason.
- Negation lists: «Никаких таблиц, никаких чеков, никакой рутины». Say what does happen.
- Question-then-answer and colon reveals: «Результат? …», «Главное: …», «Итог —».
- Stock openers: «В современном мире», «Представь, что…», «Встречай…», «Забудь о…», «Мы рады сообщить», «Откройте для себя», «на новый уровень».
- Puffery and empty adjectives: революционный, уникальный, инновационный, удобный, мощный, умный, лучший, идеальный, бесшовный — replace each with the fact it stands for.
- Dash as a dramatic pause. In Russian keep a dash only where grammar requires it (subject—predicate, omitted verb); in headlines, buttons and short posts rebuild the sentence instead. In English, no em dashes in short copy.
- Reflexive threes and identical-length bullets. Use as many items as there are real facts.
- Канцелярит and filler (Главред): «осуществлять», «является», «данный», «в рамках», «с целью», «производить оплату», «на сегодняшний день», «в целом», «достаточно», «очень», «максимально». See `references/russian-infostyle.md`.

## 5. Formats

Details, limits and worked examples: `references/formats.md`.

| Format | Shape | Hard limits |
|---|---|---|
| Broadcast / announcement post (video + caption) | bold headline → one line "what changed + the action" → 3–5 anchored items (do + get) → honest limits/price note → the button does the CTA | caption ≤ 1024 chars, Telegram HTML only (`<b>`, `<i>`, `<a>`), one post per language |
| Bot message | heading with emoji anchor → key data → one next step; buttons name the action | follows `CLAUDE.md` UI/UX table; confirm destructive actions |
| Mini App microcopy | button = verb + object («Записать трату»), title = noun, empty state = what to do next, error = what happened + how to fix | 1–3 words for buttons, no emoji icons |
| Push / reminder | one fact + one action, under ~90 chars | no clickbait, no fake urgency |
| Landing (moneymanager.kz) | headline (outcome) → subhead (how) → proof only if real → CTA «Открыть в Telegram» | one message, one CTA |
| Social ad (Threads, Instagram, X) | founder's voice, first person, casual (lowercase ok): one recognisable situation → 1–2 examples in quotes → link; no lists or headings | ≤ 500 chars on Threads; personal claims only from the owner |
| Video caption / channel post | «**Заголовок.** 1–2 sentences» like Telegram's own channel | no hashtags, no CTA spam |

## 6. Honesty rules (money app, trust is the product)

- Never invent numbers, users, reviews, savings or "N people already…". Missing proof → `[НУЖНО: …]` and the closest true claim.
- State limits and paid parts plainly, near the feature they limit. An existing user who discovers a hidden limit later stops trusting every other line.
- Do not imply the app moves real money: a transfer between accounts is *recorded*, not executed.
- The bot does not save a parsed expense on its own: the person confirms with «Сохранить». Describe it that way.
- No fake urgency, scarcity or guilt («только сегодня», «ты теряешь деньги каждый день»).

## 7. Editing an existing text (seven sweeps, short)

Run in order, then loop back once: **Clarity** (one idea per block, no assumed knowledge) → **Voice** (one register, «ты» throughout) → **So what** (every claim has a benefit) → **Prove it** (every claim is checkable in code or data) → **Specificity** (numbers, names, real examples) → **Emotion** (the reader's real situation, not hype) → **Zero risk** (limits, price, «можно отменить» stated near the CTA). Details: `references/editing.md`.

## 8. Output

- Default: the finished copy, ready to paste, in a quote block per language, with Telegram HTML where it will be sent as HTML.
- Then at most 5 short lines: what changed and why (only for B/C or when asked), and every `[ПРОВЕРИТЬ]` / `[НУЖНО]` left open.
- Headline: offer 2–3 options only when the headline is the open question; recommend one.
- Self-check before handing over (silently): facts verified in code; one action; no item from section 4; dash and exclamation count; caption length; kk/en carry the same facts as ru; labels match the app exactly.

# Formats

## Broadcast post to all users (video + caption)

Sent with `/broadcast` (admin): video file + three captions (ru, kk, en). Each user gets one post in their language with the «Открыть приложение» button under it, so the text itself does not need a link.

Shape:
1. `<b>Headline</b>` — plain, says what happened. One punch at most.
2. One line: what changed for the reader + the action («Нажми «Открыть приложение» под видео»).
3. 3–5 items, each starts with an emoji anchor, says what the person does and what they get. Each item is a real, shipped feature.
4. Limits / price note: plain numbers, right after the features they limit, with what stays free.
5. No sign-off, no hashtags, no «Спасибо, что вы с нами».

Limits: caption ≤ 1024 characters (Telegram); Telegram HTML only (`<b>`, `<i>`, `<a href>`); no Markdown. Count length per language; Kazakh runs ~10–15 % longer than Russian.

Worked example (approved, 2026-12-02):

> **Money Manager обновился**
>
> Учёт теперь ведётся в приложении прямо в Telegram, с новым дизайном. Нажми «Открыть приложение» под видео.
>
> 🎙 Скажи голосом или напиши «продукты 2000». Бот сам разберёт сумму, категорию и дату, останется нажать «Сохранить».
> 💬 Спроси «сколько ушло на продукты в ноябре?» и получи ответ с графиком по месяцам.
> 💳 Карты, депозиты и наличные собраны на одном экране. Перевод с карты на депозит тоже можно записать.
> 👨‍👩‍👧 В общем бюджете траты других участников и итоги месяца приходят в чат карточками.
> 🌙 Тёмная тема включается вместе с тёмной темой телефона.
>
> Голос, запись строкой и вопросы работают на ИИ. Бесплатно ими можно пользоваться 3 раза за 2 недели, с Premium до 20 раз в день. Записывать вручную и всё остальное можно без ограничений.

What the first draft got wrong and why it changed: «Мы переделали приложение с нуля: новый дизайн и много нового» (any app could say it) → concrete «учёт теперь в приложении»; «— и готово» (dash punch, and false: the user must confirm) → «останется нажать „Сохранить“»; «Про вопросы к ИИ… лимит» (wrong: voice and one-line entry also spend it) → checked in `AiRequestGuard` callers.

## Telegram channel post / video caption

Telegram's own style: `**Заголовок.**` then 1–2 sentences of what you can do now. One feature per post or clip. Navigation to the series at the end if there is one. No emoji wall, no hashtags.

> **Запись голосом.** Нажми на микрофон и скажи, что потратил, даже несколько трат сразу. Бот разберёт суммы, категории и даты.

## Social posts: Threads, Instagram, X (ads for strangers)

Write as the founder talking to people, not as a brand. The owner rejected brand-style drafts for Threads (2026-12-02: «вообще не естественно»): bold headline, feature list, «Бот разберёт…, останется нажать…» read as an ad and get scrolled past.

- First person, casual: «пилю бота», «сделал себе», «кидаешь голосовое». Lowercase is normal on Threads (offer capitalised if the owner prefers).
- One situation or pain the reader recognises, then 1–2 concrete examples in quotes, then the link. No feature lists, no headings, no emoji bullets.
- Short lines, blank line between thoughts, ≤ 500 characters (Threads limit).
- Soft ending: «может кому-то пригодится», «буду рад фидбеку». No «Попробуй прямо сейчас».
- Personal claims (why the founder built it, how long) only from the owner; otherwise `[ТВОЯ ПРИЧИНА]`.
- Honesty still applies: «основное бесплатно» rather than «бесплатно» while AI features have a limit.
- Bot link: `t.me/moneyManagerAIbot` (from moneymanager.kz).

Approved tone example:

> пилю телеграм-бота для учёта расходов
>
> кидаешь ему голосовое «кофе 900, такси 1500», он сам раскидывает по категориям. в конце месяца спрашиваешь «сколько ушло на еду» и он отвечает с графиком
>
> основное бесплатно, буду рад фидбеку
> t.me/moneyManagerAIbot

## Bot messages (inside the bot)

Follow `CLAUDE.md` UI/UX table: instant confirmation with details, heading with an emoji anchor, blank lines between blocks, buttons named by action («Записать трату», not «OK»), «Назад» at the bottom, confirm destructive actions, human error text (what happened + what to do). Use `messages*.properties` keys in all three languages; never hardcode.

Error formula: what happened → why (if useful) → what to do. «Не получилось разобрать фразу. Скажи сумму и на что, например „такси 1500“.»

## Mini App microcopy

- Button: verb + object, 1–3 words: «Записать трату», «Сохранить», «Открыть отчёт».
- Screen title: noun: «Счета», «Перевод».
- Empty state: what to do next, one line + the button: «Пока нет счетов. Добавь карту или наличные, чтобы видеть общий баланс.»
- Toast: past tense fact: «Сохранено», «Переведено: Kaspi Gold → Подушка, 50 000 ₸».
- No explanation paragraphs, no emoji icons, no eyebrow labels (owner rules).
- Keys go to `webapp/src/i18n/{ru,kk,en}.ts`, all three languages in the same change.

## Push / reminder

One fact + one action, ≤ ~90 characters, no urgency tricks. «☕ Пора записать траты за сегодня. Это займёт минуту.» → better: «☕ Запиши траты за сегодня» + button.

## Landing (moneymanager.kz)

Headline = outcome for the reader; subhead = how (Telegram, voice); one CTA «Открыть в Telegram». Proof only if real (user count from the database, a real quote with permission). Structure: discomfort → what changes → how it works in 3 steps → limits/price → CTA again.

## Translating ru → kk / en

Rebuild each sentence in the target language from the facts, keep the same order of items and the same numbers, use the glossary in `product-facts.md`. Then check length (caption limit) and that every button name matches that language's UI.

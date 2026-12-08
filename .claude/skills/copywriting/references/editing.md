# Editing: seven sweeps and the useful bits of persuasion

From Corey Haines' `copy-editing` (seven sweeps) and `marketing-psychology`, cut to what applies to a personal-finance bot.

## Seven sweeps (run in order, loop back once)

1. **Clarity** — one idea per block; no term the reader has not seen in the app; no sentence doing two jobs. Rule of One (one main idea), You Rule (talk to the reader).
2. **Voice and tone** — «ты» throughout, same plainness from first to last line, no sudden corporate or sudden slang.
3. **So what** — after each claim ask «и что мне с этого?». «Есть отчёты» → «Видно, на что ушло больше всего за месяц».
4. **Prove it** — every claim is true in the code or data today. Numbers come from config, not memory.
5. **Specificity** — swap adjectives for examples and numbers: «быстро» → «одной фразой», «много функций» → name two.
6. **Heightened emotion** — the reader's real moment (конец месяца, «куда ушли деньги?», общий бюджет с семьёй), not hype words.
7. **Zero risk** — say what is free, what is limited, that nothing is charged automatically (only if true), near the action.

## Quick checks

- Word: stop-words from `russian-infostyle.md`, banned vocabulary from `ai-tells.md`.
- Sentence: > 20 words, passive, two dashes, starts with «Мы».
- Paragraph: more than 3 lines in a Telegram post, same shape as the previous one.

## Persuasion that fits (and what not to use)

Use, honestly:
- **Jobs to be done** — people don't want «учёт», they want to know where the money went and stop arguing about the shared budget. Lead with that job.
- **Awareness level** — existing users need «what changed for me»; new users need «what is this».
- **Concreteness / picture superiority** — a real phrase in quotes («продукты 2000») beats a description of NLP.
- **Endowment effect** — «твои счета», «твой отчёт за ноябрь» after onboarding.
- **Reciprocity** — give the useful thing first (a month report), ask for Premium after.
- **Loss framing, carefully** — only with real numbers the user can verify in their own report.

Do not use: fake scarcity («осталось 3 места»), fake social proof («тысячи людей уже…» without a number from the database), countdown urgency, guilt about spending, «бесплатно» for something limited without saying the limit.

## Common problems and fixes

| Problem | Fix |
|---|---|
| Wall of features | 3–5 items, each do + get; the rest goes in the app |
| Corporate speak | rewrite with the reader as subject and a plain verb |
| Weak opening | first line says what changed for the reader |
| Buried CTA | the action is in line 2 and in the button |
| Generic claims | swap test against Monefy / CoinKeeper / Kaspi; rewrite what fails |
| Hidden limit | move the limit next to the feature, with numbers |
| Reads as AI | run `ai-tells.md` self-check |

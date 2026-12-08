# Russian infostyle (Ilyakhov / Главред)

Infostyle = facts, the reader's benefit, honesty, no "стоп-слова". Run every Russian line through these categories. Glavred (glvrd.ru) flags the same things; the owner can paste a text there for a score.

## Stop-word categories and fixes

| Category | Examples | Fix |
|---|---|---|
| Канцелярит | осуществлять, производить, являться, данный, в рамках, с целью, в случае, наличие, на сегодняшний день, в настоящее время | plain verb: «оплатить», «это», «этот», «чтобы», «если», «сейчас» |
| Отглагольные существительные | «осуществление записи», «произведение оплаты», «для получения доступа» | verb: «записать», «оплатить», «чтобы открыть» |
| Пассив | «трата была записана», «отчёт формируется» | active: «бот записал трату», «отчёт готов» |
| Оценки без фактов | удобный, быстрый, простой, качественный, отличный | the fact behind it: «за 2 секунды», «одной фразой» |
| Усилители | очень, максимально, абсолютно, крайне, действительно, реально | delete |
| Неопределённость | некоторые, определённые, различные, многие, ряд | name them or delete |
| Вводные и паразиты | в целом, по сути, как бы, собственно, кстати, вообще | delete |
| Модальность-обещания | «поможет сэкономить», «позволит контролировать», «можно будет» | what happens: «видно, сколько ушло» |
| Штампы | «в кратчайшие сроки», «широкий спектр», «индивидуальный подход», «команда профессионалов» | fact or delete |
| Местоимения-пустышки | «мы», «наш» in every sentence | make the reader the subject |
| Газетные обороты | «стоит отметить», «важно понимать», «не секрет, что» | delete, say the thing |

## Sentence rules

- One sentence, one thought. Over ~20 words — split.
- Subject and verb early. «Бот записал трату», not «Трата, которую ты назвал голосом, была записана ботом».
- Numbers as digits with a space: «2 000 ₸», «3 раза», «20 в день». Currency sign after the number with a non-breaking space.
- Quotes «ёлочки», inner quotes „лапки“. «Ё» where the app uses it (Отчёты, Ещё, Тёмная).
- Lists: each item starts the same way (verb or noun), no period mismatch.
- Dash: grammatical only. Never as a dramatic pause, never twice in one sentence.

## Register check

- «ты», never mixed with «вы» in one piece.
- Gender-neutral: avoid past-tense verbs that mark gender for the reader («ты потратил»); use «ушло», «записано», present or future tense.
- No diminutives for money («денежки», «копеечка»), no slang the app itself does not use.

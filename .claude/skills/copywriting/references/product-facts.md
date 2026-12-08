# Product facts and glossary

Facts drift. Look each one up when you use it; this file says where, and gives the glossary as of 2026-12-02.

## Where the truth lives

| Fact | Source |
|---|---|
| AI limits (free window, Premium per day) | `app/src/main/resources/application.yml` → `ai.rate-limit.*` (2026-12: free 3 per 14 days, Premium 20 per day) |
| What spends the AI limit | `web/.../ai/AiRequestGuard.kt` callers: questions (`AskController`), voice and one-line text entry (`VoiceController` `/voice`, `/voice/text`, `/voice/amount`), AI column guess on import. Manual keypad entry is free. |
| How the app describes Free vs Premium | `subscription.view.free` / `.paid` in `core/src/main/resources/messages*.properties` («Всё остальное без ограничений») |
| Bot button and message labels | `core/src/main/resources/messages_{ru,kk,en}.properties` (+ default `messages.properties`) |
| Mini App labels | `webapp/src/i18n/{ru,kk,en}.ts` |
| Premium price and tiers | `webapp/src/premium/*`, `SubscriptionLimitsService`, Tribute config — verify before quoting a price |
| Features that exist | the Mini App screens in `webapp/src/` and `docs/webapp/00-STATUS.md`; if a feature is behind a flag or "coming soon" (Apple Pay), do not announce it as available |

## Facts that are easy to get wrong

- A parsed expense is shown for review; the person taps «Сохранить». It is not saved silently.
- A transfer between accounts is a record, not a bank transfer.
- Live cards in chat: group members' operations and digests (month totals) arrive as animated cards (MP4) since 2026-12; widgets are refused by Telegram for regular bots.
- Dark theme follows the phone by default («Тема: Системная»), switchable in «Ещё».
- Languages: ru, kk, en. Fallback ru.
- Currencies per group: KZT, USD, RUB, EUR, KGS (verify in code before listing).

## Glossary (use exactly these words)

| Concept | ru | kk | en |
|---|---|---|---|
| Home tab | Главная | Басты | Home |
| More tab | Ещё | Тағы | More |
| Accounts | Счета | Шоттар | Accounts |
| Reports | Отчёты | Есептер | Reports |
| Categories | Категории | Санаттар | Categories |
| Budgets | Бюджеты | Бюджеттер | Budgets |
| Debts | Долги | Қарыздар | Debts |
| Reminders | Напоминания | Еске салғыштар | Reminders |
| Groups | Группы | Топтар | Groups |
| Save | Сохранить | Сақтау | Save |
| Cancel | Отмена | Бас тарту | Cancel |
| Dark (theme) | Тёмная | Қараңғы | Dark |
| AI | ИИ | ИИ | AI |
| Open the app (bot button) | 📱 Открыть приложение | 📱 Қосымшаны ашу | 📱 Open the app |
| Groceries (default category) | Продукты | Азық-түлік | Groceries |
| Premium | Premium | Premium (Premium-де) | Premium |

Refresh a row with: `grep -m1 "^\s*<key>: '" webapp/src/i18n/{ru,kk,en}.ts` or `grep -H "^<key>=" core/src/main/resources/messages*.properties`.

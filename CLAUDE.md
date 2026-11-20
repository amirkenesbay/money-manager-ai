# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Workflow Requirements

Before starting any task, describe what you are going to do. After completing the task, report what was done.

## UI/UX Thinking — Required For Every Change

**Before every code change** you must think like a senior UI/UX engineer. This is a Telegram bot, so UI/UX here means:

### Principles

| Principle | How it applies in the Telegram bot |
|-----------|------------------------------------|
| **Instant feedback** | Every user action gets a visible response. Saved an expense? Show a confirmation with details. Pressed a button? The bot replies immediately. |
| **State clarity** | The user always understands where they are in the dialog, what is expected of them, and what just happened. Never leave the user in the dark. |
| **Progressive disclosure** | Don't dump everything at once. Show the main thing first; reveal details on demand (a "More" button, nested menus). |
| **Forgiveness** | Allow cancellation, provide "Back" buttons, confirm destructive actions (deletion). Undo > confirm where possible. |
| **Breathing space** | Message text must not be a wall. Use blank lines, emoji as visual anchors, lists instead of running prose. |
| **Consistency** | Same actions — same UX. "Back" is always at the bottom, confirmation formats are unified, emoji usage is systematic. |
| **Content hierarchy** | Most important first. Headings marked by emoji, key data highlighted, secondary info smaller or on demand. |

### Pre-implementation Checklist

Before every change, ask yourself:

1. **Messages**: Is the text clear? Not too long? Is there visual structure (paragraphs, emoji markers)?
2. **Buttons**: Does the button text clearly describe the action? Is the order logical? Is the primary action emphasized?
3. **Flow**: Is the user's path minimal? Any unnecessary steps? Is there a "Back" on every screen?
4. **Feedback**: After an action, does the user get a confirmation? See the result?
5. **Errors**: If something went wrong, does the user understand what and why? Do they know how to fix it?
6. **Edge cases**: Empty list? Overly long name? First use (onboarding)?

### Anti-Patterns

| ❌ Don't | ✅ Do |
|----------|-------|
| Silence after an action | Show a confirmation with details |
| Wall of text without formatting | Structure: heading, lists, spacing |
| Buttons without clear context | Button text = action ("Add expense", not "OK") |
| Dead end with no "Back" | A return button on every screen |
| Destructive action without confirm | Confirmation before deletion |
| Raw technical errors shown to the user | Human-readable error messages |

## Project Overview

A Telegram bot for personal and shared financial management built with Spring Boot, Kotlin, and the Chat Machinist state machine framework. The bot uses MongoDB for data persistence and supports multi-user group accounting with invite-based sharing.

## Build & Development Commands

### Java Version

**⚠️ IMPORTANT: Requires JDK 21.** Higher versions (e.g., JDK 25) are not supported by the Kotlin Gradle plugin.

**Before running any Gradle commands or starting the application, you MUST switch to Java 21:**

```bash
# Check current Java version
java --version

# If not Java 21, switch to it (example commands, adjust for your system):
# macOS with jenv:
jenv local 21

# macOS/Linux with SDKMAN:
sdk use java 21.0.2-tem

# Or set JAVA_HOME manually:
export JAVA_HOME=/path/to/jdk21
export PATH=$JAVA_HOME/bin:$PATH

# Verify Java 21 is active
java --version  # Should show: openjdk 21.x.x
```

### Running the Application

```bash
# FIRST: Ensure Java 21 is active (see above)

# Build the project
./gradlew build

# Run the application
./gradlew :app:bootRun

# Run with specific profile
./gradlew :app:bootRun --args='--spring.profiles.active=dev'
```

### Database

```bash
# Start MongoDB via Docker Compose
docker-compose up -d

# Stop MongoDB
docker-compose down

# View MongoDB logs
docker-compose logs -f mongodb
```

MongoDB runs on port 27019 (host) and uses database `moneyManagerBot` with credentials in `application.yml`.

### Environment Variables

Required configuration in `application.yml`:
- `GEMINI_API_KEY` - Google Gemini API key for NLP (defaults to hardcoded value if not set)
- `MONGO_HOST` - MongoDB host (defaults to `localhost`)

Bot token is hardcoded in `application.yml` (not recommended for production).

### Testing

```bash
# Run all tests
./gradlew test

# Run specific test class
./gradlew :core:test --tests "ai.moneymanager.service.GroupServiceTest"

# Run tests with output
./gradlew test --info
```

### Code Quality

```bash
# Clean build directory
./gradlew clean

# Check dependencies
./gradlew dependencies

# View dependency tree
./gradlew dependencies --configuration runtimeClasspath
```

## Architecture Overview

### State Machine Pattern (Chat Machinist)

The bot uses a **dialog-based state machine** where user conversations flow through predefined states and transitions:

- **States** (`MoneyManagerState`): Define conversation positions (MENU, GROUP_MANAGEMENT, GROUP_CREATE_ENTER_NAME, etc.)
- **Transitions** (`DialogBuilder`): Define state changes based on events (button clicks, text input, commands)
- **Replies** (`RepliesBuilder`): Map states to message templates with keyboards
- **Context** (`MoneyManagerContext`): Maintains conversation state across transitions

### Context Fields

The `MoneyManagerContext` class stores temporary conversation state:

**User State:**
- `userInfo: UserInfo?` - Current user's persisted data (activeGroupId, groupIds)

**Group Management:**
- `pendingInviteToken: String?` - Token from /start join_TOKEN command
- `pendingGroup: MoneyGroup?` - Group to join (fetched by invite token)
- `pendingGroupOwnerInfo: UserInfo?` - Owner info for confirmation screen
- `currentGroup: MoneyGroup?` - Currently selected/created group
- `groupNameInput: String?` - User's input for group name
- `userGroups: List<MoneyGroup>` - User's groups for selection lists
- `isQuickGroupCreation: Boolean` - Flag for quick group creation flow

**Category Management:**
- `categoryNameInput: String?` - User's input for category name
- `categoryIconInput: String?` - User's input for category icon (emoji)
- `categoryTypeInput: CategoryType?` - EXPENSE or INCOME
- `currentCategory: Category?` - Selected category for editing/deletion
- `categories: List<Category>` - Categories in current group
- `categoriesCountToDelete: Int` - Number of categories to be deleted

**NLP Processing:**
- `nlpGroupName: String?` - Group name parsed from NLP
- `nlpResponse: String?` - Generic response message for out-of-context queries

**IMPORTANT**: Context is mutable and shared across transitions. Always populate context in `action {}` blocks before transitioning to states that depend on it.

### Key Architectural Layers

1. **Dialog Layer** (`chat/dialog/`): State transitions and conversation flow
2. **Reply Layer** (`chat/reply/`): Message templates and keyboard definitions
3. **Service Layer** (`service/`): Business logic (GroupService, UserInfoService, CategoryService, CommandParserService)
4. **Repository Layer** (`repository/`): Data access with Spring Data MongoDB
5. **Domain Layer** (`domain/model/`): Business entities, state definitions, and NLP models

### Configuration Flow

```
Application Start
  ↓
MoneyManagerChatConfig (creates ChatBuilder)
  ↓
MoneyManagerDialog (defines transitions)
  ├─ startMoneyManagerDialogTransition (handles /start, /join)
  ├─ joinGroupDialogTransitions (group invitation flow)
  ├─ groupDialogTransitions (group management)
  ├─ categoryDialogTransitions (category management)
  └─ nlpDialogTransitions (NLP command processing)
  ↓
MoneyManagerReplyConfig (maps states to replies)
  ├─ menuReply() → MENU state
  ├─ groupManagementReply() → GROUP_MANAGEMENT state
  ├─ categoryManagementReply() → CATEGORY_MANAGEMENT state
  └─ nlpResponseReply() → NLP_RESPONSE state
```

## Modules

Gradle multi-module build, one deployable jar:

| Module | Contents | Depends on |
|---|---|---|
| `core` | `domain`, `repository`, `service`, `mapper`, `config`; `messages*.properties`, `prompts/` | Spring Boot, Spring Data MongoDB, Gemini SDK |
| `bot` | `chat/**` — dialogs, replies, Telegram rendering, `chat.telegram` services | `core`, chat-machinist, telegrambots |
| `web` | `web/**` — REST API for the Mini App | `core`, Spring Web, Jackson 3 |
| `app` | `MoneyManagerAIApplication`, `application.yml`, `logback.xml` | `core`, `bot`, `web` |

- `core` and `web` cannot see the bot or Telegram libraries — a forbidden import does not compile.
- Telegram rendering (HTML, message texts) lives in `bot`; `core` services expose data (`build*`), the bot formats it.
- `core` notifies the bot through Spring events (e.g. `NewUserRegistered`), never by calling it.
- Shared test fixtures live in `core/src/testFixtures` (`ai.moneymanager.testing`); consume them with `testImplementation(testFixtures(project(":core")))`.
- Bot rendering is pinned by `BotRenderingSnapshotTest` (`bot`); a snapshot diff means user-visible text changed.
- Kotlin forbids smart casts on properties from another module: copy into a local `val` first.

## Critical Patterns & Conventions

### Adding New States

1. Add state to `MoneyManagerState` enum
2. Create reply function in appropriate reply file (e.g., `GroupReply.kt`)
3. Register reply in `MoneyManagerReplyConfig`
4. Add transitions in appropriate dialog file (e.g., `GroupDialogs.kt`)

Example:
```kotlin
// 1. Add to State.kt
enum class MoneyManagerState {
    // ...
    MY_NEW_STATE
}

// 2. Create reply in GroupReply.kt
fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.myNewStateReply() {
    reply {
        state = MoneyManagerState.MY_NEW_STATE
        message {
            text = "Message content"
            keyboard {
                buttonRow {
                    button {
                        text = "Button text"
                        type = MoneyManagerButtonType.MY_BUTTON
                    }
                }
            }
        }
    }
}

// 3. Register in MoneyManagerReplyConfig
myNewStateReply()

// 4. Add transition in GroupDialogs.kt
transition {
    name = "Transition to my new state"
    condition {
        from = MoneyManagerState.PREVIOUS_STATE
        button = MoneyManagerButtonType.MY_BUTTON
    }
    then {
        to = MoneyManagerState.MY_NEW_STATE
    }
}
```

### Context Management

Always update `context.userInfo` when state changes affect user data:

```kotlin
action {
    val userId = user.id
    val updatedData = service.updateData(userId)

    // IMPORTANT: Update context to reflect changes
    context.userInfo = context.userInfo?.copy(
        activeGroupId = updatedData.activeGroupId,
        groupIds = updatedData.groupIds
    )
}
```

### Command Handling with Parameters

Commands with deep links or parameters must use `guard` instead of exact `text` matching:

```kotlin
// WRONG - won't match "/start join_TOKEN"
condition {
    eventType = EventType.COMMAND
    text = "/start"
}

// CORRECT - matches "/start" with any parameters
condition {
    eventType = EventType.COMMAND
    guard {
        update.message?.text?.startsWith("/start") == true
    }
}
```

### Text Formatting with trimMargin

For multi-line text with dynamic content, use `trimMargin()` with `|` prefix for consistent alignment:

```kotlin
text = """
    |📋 Title
    |
    |Static text: ${dynamicVariable}
    |
    |$multiLineContent
    |
    |Footer text
""".trimMargin()
```

This prevents indentation issues in Telegram messages.

### NLP Processing with Triggered Transitions

NLP transitions use a special pattern to process user input and immediately transition to confirmation/response:

```kotlin
transition {
    name = "Process text via NLP"
    condition {
        from = MoneyManagerState.MENU
        eventType = EventType.TEXT
    }
    action {
        // Parse command and populate context
        processNlpMessage(userMessage, context, commandParserService)
    }
    then {
        to = MoneyManagerState.MENU
        noReply = true  // Don't send reply yet
        trigger { sameDialog = true }  // Trigger another transition immediately
    }
}

// Follow-up triggered transition checks context and routes to appropriate state
transition {
    name = "Show NLP confirmation"
    condition {
        from = MoneyManagerState.MENU
        eventType = EventType.TRIGGERED
        guard { context.nlpGroupName != null }  // Check if NLP populated context
    }
    then {
        to = MoneyManagerState.NLP_CONFIRM_CREATE_GROUP
    }
}
```

This pattern allows NLP processing to populate context, then immediately evaluate which state to transition to based on the parsed command.

### Back Button Transitions

Back buttons must specify explicit `from` states - wildcards don't work reliably:

```kotlin
// Add separate transition for each state with back button
transition {
    name = "Back to menu from state X"
    condition {
        from = MoneyManagerState.STATE_X
        button = MoneyManagerButtonType.BACK_TO_MENU
    }
    then {
        to = MoneyManagerState.MENU
    }
}
```

## Data Model Relationships

```
UserInfo
  ├─ telegramUserId: Long (primary identifier)
  ├─ activeGroupId: ObjectId? (current group)
  └─ groupIds: Set<ObjectId> (all groups user belongs to)

MoneyGroup
  ├─ id: ObjectId
  ├─ name: String
  ├─ inviteToken: String (9-char alphanumeric, unique)
  ├─ ownerId: Long (creator's Telegram ID)
  ├─ memberIds: Set<Long> (all member Telegram IDs)
  └─ type: GroupType (PERSONAL or SHARED)

Category
  ├─ id: ObjectId
  ├─ name: String
  ├─ icon: String? (emoji)
  ├─ type: CategoryType (EXPENSE or INCOME)
  └─ groupId: ObjectId (compound unique with name)
```

**MongoDB Collections**: `money_manager_user`, `money_group`, `category`

**Important**: Always keep `UserInfo.groupIds` and `MoneyGroup.memberIds` in sync when adding/removing users from groups.

**Default Categories**: When a group is created, default categories are auto-created (names are in Russian because the bot's UI language is Russian):
- Expenses: Продукты, Транспорт, Развлечения, Здоровье, Одежда, Образование, Другое
- Income: Зарплата, Подарки, Другое

## Common Conversation Flows

Note: button labels shown below in Russian (e.g., "Совместный учет", "Создать группу", "Назад") are the actual user-facing strings in the bot.

### Group Creation Flow
```
MENU → (click "Совместный учет")
  → GROUP_MANAGEMENT → (click "Создать группу")
  → GROUP_CREATE_ENTER_NAME → (user types name)
  → [Action: createGroup()]
  → GROUP_INVITE_SHOW → (click "Назад")
  → MENU
```

### Group Join Flow (via invite link)
```
/start join_TOKEN
  → STARTED
  → [Action: fetch group by token]
  → GROUP_JOIN_CONFIRM → (click "Присоединиться")
  → [Action: joinGroup()]
  → MENU
```

### NLP Text Command Flow
```
User sends text: "Создай группу Семья"
  → [CommandParserService.parseCommand() via Gemini]
  → CreateGroup command detected
  → NLP_CONFIRM_CREATE_GROUP → (click "Создать")
  → [Action: createGroup()]
  → GROUP_INVITE_SHOW
```

### NLP Voice Command Flow
```
User sends voice message
  → [TelegramFileService downloads audio bytes]
  → [CommandParserService.parseVoiceCommand() via Gemini]
  → Gemini transcribes and calls function
  → Same flow as text NLP processing
```

## Gemini NLP Integration

The bot uses Google Gemini 2.5 Flash for natural language command parsing via function calling. Supports both text and voice messages.

### Key Components

- **CommandParserService** (`service/CommandParserService.kt`): Parses user text/voice into typed `BotCommand` objects using Gemini function calling
- **TelegramFileService** (`service/TelegramFileService.kt`): Downloads voice messages from Telegram API
- **NlpDialogs** (`chat/dialog/NlpDialogs.kt`): Handles NLP-triggered state transitions
- **GeminiArgsMapper** (`mapper/GeminiArgsMapper.kt`): Maps Gemini function call arguments to Kotlin data classes

### Configuration

Set Gemini API key in `application.yml` or environment variable:
```yaml
gemini:
  api-key: ${GEMINI_API_KEY:your-key-here}
  model: gemini-2.5-flash
```

### Available NLP Functions

Defined in `BotFunctions.kt`:
- `createGroup(name)` - Create a new group
- `addExpense(amount, category, description?)` - Record an expense (planned)
- `addIncome(amount, category, description?)` - Record income (planned)
- `outOfContext(userMessage)` - Fallback for non-financial queries

### Voice Message Processing

Voice messages are automatically transcribed by Gemini and processed like text:

1. User sends voice message in MENU or NLP_RESPONSE state
2. `TelegramFileService.downloadVoice()` fetches audio bytes from Telegram
3. `CommandParserService.parseVoiceCommand()` sends audio to Gemini with prompt
4. Gemini transcribes speech and calls appropriate function
5. Same flow as text NLP processing continues

**Important**: Gemini function calling requires Java reflection, so Kotlin compilation must enable `-javaParameters` flag (already configured in `build.gradle.kts`).

### Adding New NLP Functions

1. Add method to `BotFunctions` class (parameters must use wrapper types for Gemini)
2. Create argument data class with `@Description` on properties
3. Add `GeminiFunction` enum entry
4. Add sealed class variant to `BotCommand`
5. Handle mapping in `CommandParserService.parseFunctionCall()`
6. Handle the new command type in `NlpDialogs.kt`

```kotlin
// 1. Add to BotFunctions (use wrapper types: String, Double, not primitives)
fun myNewFunction(
    arg1: String,  // NOT kotlin.String - use java.lang.String
    arg2: Double   // NOT Double? - required params should be non-null
): Unit = Unit

// 2. Define arguments in domain/model/nlp/arguments/
data class MyNewFunctionArgs(
    @Description("Field description")
    val arg1: String,
    val arg2: Double
)

// 3. Add to GeminiFunction enum
enum class GeminiFunction {
    MY_NEW_FUNCTION;

    companion object {
        fun from(name: String?): GeminiFunction? = when (name) {
            "myNewFunction" -> MY_NEW_FUNCTION
            // ...
        }
    }
}

// 4. Add to BotCommand sealed class
sealed class BotCommand {
    data class MyNewCommand(val arg1: String, val arg2: Double) : BotCommand()
}

// 5. Handle in CommandParserService.parseFunctionCall()
GeminiFunction.MY_NEW_FUNCTION -> {
    val dto = argsMapper.map<MyNewFunctionArgs>(args)
    BotCommand.MyNewCommand(dto.arg1, dto.arg2)
}

// 6. Handle in NlpDialogs.kt processNlpCommand()
is BotCommand.MyNewCommand -> {
    // Set context and determine next state
}
```

## Dependency on Chat Machinist

This project uses two local Chat Machinist dependencies:
- `/media/LocalDisk/work/PET/projects/telegram-bots/chat-machinist` - Core framework
- `/media/LocalDisk/work/PET/projects/telegram-bots/chat-machinist-mongo-persistence` - MongoDB integration

When encountering Chat Machinist-related compilation errors or API questions, scan these projects to understand:
- Transition/Reply builder APIs
- State persistence mechanisms
- Button and event type handling
- Dialog configuration patterns

## MongoDB Configuration

The application uses custom converters for LocalDateTime ↔ Date mapping (see `MongoConfig.kt`). Entity classes use:
- `@Document(collection = "...")` for collection mapping
- `@Id` for MongoDB ObjectId primary keys
- `@CreatedDate` and `@LastModifiedDate` for audit timestamps (requires `@EnableMongoAuditing`)

## Logging & Debugging

State transitions are logged by Chat Machinist with format:
```
chatId=XXX, userId=YYY - Matched Transition "Transition Name" in chat Money Manager Chat
```

Add debug logging in transitions:
```kotlin
action {
    println("🔍 Debug: context.userInfo = ${context.userInfo}")
    // ... business logic
}
```

## Known Issues & Workarounds

1. **"No chat id" errors**: Usually non-fatal warnings from the Chat Machinist framework; processing continues normally
2. **"AlertService is not defined"**: Expected warning when alert service isn't configured; doesn't affect functionality
3. **Button transitions not matching**: Ensure the button type is defined in `MoneyManagerButtonType` enum and registered in both reply and transition

## Testing the Bot

After code changes:
1. Restart the application: `./gradlew :app:bootRun`
2. Test basic flow: `/start` → verify the main menu appears
3. Test group creation: Click "Совместный учет" → "Создать группу" → enter a name
4. Test invite flow: Share invite link → open in a different Telegram account → verify the join process
5. Test NLP: Send natural language like "Создай группу Семья" and verify the bot parses and confirms
6. Check MongoDB: Verify data was persisted correctly in the `money_manager_user`, `money_group`, and `category` collections

## Upcoming Features

See `docs/SPEC_FINANCE_TRACKING.md` for the detailed specification of planned finance tracking features:

- **Balance Management**: Initial balance setup, group-wide balance tracking
- **Transaction Recording**: Add expenses/incomes with categories, amounts, dates, descriptions
- **Date Selection**: Quick buttons (today/yesterday/day before) + calendar component
- **Transaction History**: View, filter, and paginate transactions by type, period, category
- **Transaction Editing**: Edit or delete individual transactions or in bulk
- **NLP Integration**: Parse transaction commands from text/voice (e.g., "Потратил 5000 на продукты вчера")

These features will add new states, entities (Transaction), and extend the NLP capabilities.

## Code Style Guidelines

- Use Kotlin idioms: data classes, extension functions, null-safety (`?.`, `?:`)
- Prefer immutability: use `val` over `var`, immutable collections
- Service methods should be small and focused (Single Responsibility)
- Avoid business logic in Dialog/Reply builders — delegate to Services
- Use meaningful names: `createGroupTransition()` not `transition1()`
- Enum naming: `UPPER_SNAKE_CASE` for states/button types, `PascalCase` for classes

## Clean Code Principles

> **Skills to load first.** Before writing, changing, refactoring or reviewing any code (backend or `webapp/`), load the `clean-code` skill (`.claude/skills/clean-code`); it sits on top of the Ponytail plugin (smallest complete change). For webapp review also `frontend-code-review`; for anything the user sees also `liquid-glass-design`. Where a skill and this file disagree, this file wins.

> **Subagents (owner, 2026-11-20).** For tasks touching more than 3 files: give code search to the `Explore` agent (Haiku, `.claude/agents/Explore.md`) and writing code from a finished plan to the `coder` agent (Sonnet, `.claude/agents/coder.md`). The lead plans, reviews the diff and runs the checks. Small edits, canvas mockups, screenshots and commits stay with the lead. Rollback: revert the commit that added this paragraph and `.claude/agents/`.

> **Mandatory for Claude — non-negotiable, on every task without exception.**
> SOLID, DRY, KISS, YAGNI and the rest of the principles below are not aspirational guidelines — they are a hard contract. Every code change Claude produces must satisfy them. "I will refactor later" is forbidden; extraction and dedup happen in the same change that introduces the duplication.

### Mandatory pre-edit and pre-commit duplicate scan (run every time)

Before writing new code, and again before announcing a change is ready / staging it for commit, Claude MUST run this explicit checklist:

1. **Grep before writing.** For any new transition / reply / handler / service method, grep the touched layer for similar function bodies, identical literal strings, or duplicated control flow. If similar code exists — parameterize and reuse it; do not copy.
2. **Compare new code to its siblings.** When adding two `data class` variants of the same sealed parent, two `execute*`/`parse*`/`handle*` methods, or two transitions/replies that differ only by `state`/`type`/`event` — extract the shared body into a private helper before staging. Two near-identical 9-arg service calls in two methods = a refactor missed, not "acceptable".
3. **Hunt repeated literals.** Any string / number / emoji / format pattern that appears in two or more places goes into `chat/reply/common/FormatHelpers.kt` (or the appropriate enum/object) in the same change. Inline duplication of icons (`"🛒 "`), wrappers (`" (…)"`), or i18n keys is forbidden.
4. **Pre-commit `git diff --cached` re-read.** Before reporting a task as done, re-read the staged diff hunk-by-hunk specifically looking for: repeated blocks, identical save/load calls, parallel `when` branches that share most of their body, near-duplicate `describe()` / `successMessage()` / `executeX()` methods. Anything found must be fixed in the same commit.
5. **Kill YAGNI wrappers.** Single-line forwarders like `private fun renderX(x: X) = x.name` are dead weight — inline them. Do not introduce an abstraction layer for a future need that does not exist yet.

A failed scan blocks the commit. If Claude is asked to commit and the scan surfaces duplication, the duplication is fixed first; only then does the commit proceed.

All code must strictly follow these principles:

### SOLID

- **Single Responsibility (SRP)**: Each class and function must have one responsibility. If a method does multiple things — split it into separate methods.
- **Open/Closed (OCP)**: Code should be open for extension, closed for modification. Use interfaces and abstractions for extension points.
- **Liskov Substitution (LSP)**: Subtypes must be substitutable for their base types without breaking correctness.
- **Interface Segregation (ISP)**: Prefer small, focused interfaces over large "fat" ones.
- **Dependency Inversion (DIP)**: Depend on abstractions (interfaces), not concrete implementations. Use Spring constructor injection.

### DRY (Don't Repeat Yourself)

- Never duplicate logic. If the same code appears in multiple places — extract it into a shared function or utility.
- Reuse existing services and helpers instead of writing similar code from scratch.
- Watch for duplication across sibling transitions / reply blocks: when 3-4 transitions share the same `action { ... }` or `message { ... }` body differing only in state or input type, extract a helper (e.g. `ActionContext<...>.processX(...)`) and call it from each transition. A linter or IDE flagging "duplicated code fragment" is a direct signal — fix it in the same change, don't defer.
- Before writing a new transition/reply/service method, grep for similar logic in the same layer first and prefer parameterizing an existing helper over copy-paste.

### KISS (Keep It Simple, Stupid)

- Write the simplest, most readable code possible. Do not over-engineer.
- Prefer straightforward solutions over clever constructs unless they provide a real benefit.
- Avoid deep nesting — use early returns and guard clauses.

### YAGNI (You Aren't Gonna Need It)

- Do not add functionality "just in case". Implement only what is needed right now.
- Do not create abstractions preemptively — abstract only when there is a real need.

### Additional Principles

- **Pure functions**: Where possible, write functions without side effects — they take data in, return a result.
- **Meaningful names**: Variable, function, and class names must clearly reflect their purpose. Avoid abbreviations unless absolutely necessary.
- **Small functions**: Functions should be short (~20 lines max) and do one thing. If a function is long — break it up.
- **No comments**: The codebase carries no comments at all — no `//`, no `/* */`, no KDoc. Code must be self-documenting through naming and structure. If a fragment seems to need an explanation, rename it or extract it instead of describing it. This applies to new code as well: never add a comment, including a KDoc header on a new class or function.
- **Fail fast**: Validate inputs at the start of a function and throw errors early — do not let invalid data propagate deeper.
- **Composition over Inheritance**: Prefer composition over inheritance for behavior reuse.
- **No magic strings/numbers — strictly forbidden**: Any string or number literal that carries meaning beyond a single, trivial, throwaway usage MUST be extracted into a named constant. This is non-negotiable.
  - **Always extract** literals that:
    - are repeated in more than one place (even twice);
    - encode business logic, an identifier, a format, a default value, or a fallback (e.g. default category icon `"📌"`, sign markers `"+"` / `"−"`);
    - act as visual anchors reused across screens (separators, section headers like `"🕒 Последние:"`, status badges);
    - are format patterns (`"#,##0"`, `"dd.MM.yyyy"`, `"dd.MM"`), currency symbols (`"₸"`), visual separators (`"━━━"`), emoji fallbacks, deep-link prefixes (`"join_"`), MIME types, regex patterns;
    - are external function/method names (e.g. Gemini function names) — put them in the enum/object that defines them;
    - are numeric parameters like limits, timeouts, page sizes, retry counts, day offsets (`0` for today, `1` for yesterday).
  - **Where to put them**:
    - shared formatters, icons, separators, signs, and any constant used by more than one file → `chat/reply/common/FormatHelpers.kt`;
    - file-local constants that are truly used in only one file → `private const val` at the top of that file;
    - external API names → the enum/object that models that API surface.
  - **Narrow, explicitly-listed exceptions** (still prefer extraction when in doubt):
    - MongoDB collection names inside `@Document("...")`;
    - Spring `@Value("\${...}")` keys (single source of truth is `application.yml`);
    - Log messages and internal transition `name = "..."` labels — unless they encode business data, in which case derive them from the enum/object that holds that data (e.g. `quickDay.name.lowercase()`).
    - Single-screen, non-repeated user-facing copy in one `message { text = "..." }` or `button { text = "..." }` block — but the moment the same emoji/icon/phrase shows up in a second place, extract it immediately.
  - **Before adding any literal, grep the project**: if the same literal already exists (even in a different form, e.g. the same emoji written inline), reuse the existing constant. If it doesn't exist yet, create the constant in the same change — never "just add the literal and extract later".

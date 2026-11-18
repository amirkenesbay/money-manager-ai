# Install

## Ponytail (required companion, MIT, © 2026 DietrichGebert)

Source: https://github.com/dietrichgebert/ponytail — installed unchanged as a Claude Code plugin so it updates on its own. Needs `node` on PATH for its two lifecycle hooks.

Run in Claude Code, as two separate prompts:

```
/plugin marketplace add DietrichGebert/ponytail
```
```
/plugin install ponytail@ponytail
```

Default level `full`. Set another with `PONYTAIL_DEFAULT_MODE=lite|full|ultra|off`. Uninstall: `/plugin remove ponytail` (run `node scripts/uninstall.js` from a clone first to drop its statusline and mode flag).

## clean-code (this skill)

Lives in the repo at `.claude/skills/clean-code/`; Claude Code loads project skills automatically. `CLAUDE.md` tells the agent to load it before any code change.

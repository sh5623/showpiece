# Other agents

Cursor and Gemini CLI are supported in structure only: the skill follows the Agent Skills layout (a folder with `SKILL.md`), and the skills installer lists both. They are **not verified end to end**: showpiece has not been run through a full job in either.

Verified on 2026-12-14: only the installer's agent table (`vercel-labs/skills`, `docs/agents.md`) and `npx skills --help`.

## Install

```bash
npx skills add sh5623/showpiece -a cursor
npx skills add sh5623/showpiece -a gemini-cli
```

Per that table, Cursor reads project skills from `.agents/skills/` and global ones from `~/.cursor/skills/`. Gemini CLI reads project skills from `.agents/skills/` and global ones from `~/.gemini/skills/`. Any other agent that reads `SKILL.md` folders can use a copy of `skills/showpiece/` placed where it looks.

## What to do on any agent

- Ask the user in plain chat and wait for the answer. The concept pick is never skipped.
- No sub-agents: do the review as a separate pass (see [stages/review.md](../../stages/review.md)).
- Open the page through a dev server or a `file://` URL; `capture.mjs` and `measure.mjs` need only the URL and Playwright (`npm i -D playwright`, then `npx playwright install chromium`).
- No browser: do the reduced review and name the checks you could not run.

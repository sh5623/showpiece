# Codex

Agent-specific notes for running showpiece in Codex (CLI, IDE extension or app). The skill files themselves never name these tools.

Verified on 2026-12-14: `npx skills --help` (skills CLI, run without installing anything globally), the skills CLI agent table at `vercel-labs/skills` (`docs/agents.md`), and the Codex skills page (learn.chatgpt.com/docs/build-skills, reached from developers.openai.com/codex/skills). Run end to end in Codex on 2026-12-14 by the author: concepts, then build, then review; the result is one of the samples on the landing page. Not verified: the Codex sub-agents page could not be read (HTTP 404).

## Install

```bash
npx skills add sh5623/showpiece -a codex
```

Add `-g` to install for every project. The skill lands in `.agents/skills/showpiece/` (global: `~/.agents/skills/showpiece/`), which are the folders Codex scans: the working directory, parent folders up to the repository root, and the user folder. The installer symlinks by default; `--copy` copies instead. The scripts work either way. Restart Codex if the skill does not appear.

Manual install: copy `skills/showpiece/` into one of those folders.

Invoke it by typing `$showpiece` or `/skills`, or describe a design task and let Codex pick it from the description.

## Ask the user

Ask in plain chat and stop until the user answers. Offer numbered options for the concept pick so the answer can be short.

## Fresh-context reviewer

Use a sub-agent only if your Codex version offers one and the user allows it; give it the reviewer prompt and the files named in [stages/review.md](../../stages/review.md), nothing else. If you are not sure, do the separate-pass review described there.

## Open a local page

Run the dev server as a background shell command and use its `http://localhost:<port>` address, or a `file://` URL for a static page. Stop only the server you started. Pass the address to `capture.mjs` and `measure.mjs`.

## Playwright

`capture.mjs` and `measure.mjs` exit with code 3 and print an install paragraph when Playwright or Chromium is missing. A project that has `@playwright/test` already has Playwright, and when only the browser is missing the paragraph names the exact command, with the Playwright version it needs. Nothing installs automatically. With the user's consent, in the project run:

```bash
npm i -D playwright
npx playwright install chromium
```

Browser downloads may need network access that a sandboxed Codex session does not grant. If so, report that the browser check could not be done.

# Claude Code

Agent-specific notes for running showpiece in Claude Code. The skill files themselves never name these tools.

Verified on 2026-12-14: `npx skills --help` (skills CLI, run without installing anything globally), the skills CLI agent table at `vercel-labs/skills` (`docs/agents.md`), and the Claude Code docs pages "Create a marketplace" and "Install and manage plugins" at code.claude.com.

## Install

Two routes. Pick one.

Plugin marketplace (inside a Claude Code session):

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

The repository holds `.claude-plugin/marketplace.json` and `.claude-plugin/plugin.json`. Plugin skills are namespaced by the plugin name.

Skills installer (from your project folder; `-g` installs for every project):

```bash
npx skills add sh5623/showpiece -a claude-code
```

This puts the skill in `.claude/skills/` (global: `~/.claude/skills/`). The installer symlinks by default; add `--copy` to copy instead. The scripts work either way.

## Ask the user

Use the question tool for choices with a short list of options (the concept pick, keep or explore a direction). For free-form answers ask in plain chat and wait for the reply. Never continue on your own assumption at the concept pick.

## Fresh-context reviewer

Start a sub-agent with the reviewer prompt and only the files named in [stages/review.md](../../stages/review.md). Do not pass the conversation. If sub-agents are unavailable, run the separate-pass review described there.

## Open a local page

Start the project's dev server as a background shell command and use its `http://localhost:<port>` address, or use a `file://` URL for a static page. Stop only the server you started. A browser tool (a browser MCP server or the Chrome extension, if connected) can show the page to you. `capture.mjs` and `measure.mjs` need only the URL.

## Playwright

`capture.mjs` and `measure.mjs` exit with code 3 and print an install paragraph when Playwright or Chromium is missing. A project that has `@playwright/test` already has Playwright, and when only the browser is missing the paragraph names the exact command, with the Playwright version it needs. Nothing installs automatically. With the user's consent, in the project run:

```bash
npm i -D playwright
npx playwright install chromium
```

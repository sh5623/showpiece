# showpiece

[한국어](README.ko.md)

**A design skill for AI coding agents.** It asks, studies real sites, draws two or three concepts, builds only the one you pick, and checks it in a browser.

[![The showpiece landing page: the headline "Pick before it's built." next to a live concept and a note from each stage](docs/images/landing.png)](https://seungho-apps.vercel.app/showpiece)

**[See the landing page →](https://seungho-apps.vercel.app/showpiece)**, made with showpiece · [Install](#install) · [Demo job](examples/demo-job/) · [Evals](evals/)

https://github.com/user-attachments/assets/a058844e-c6bf-4b27-b0ed-7654d4028c04

## Why

Screens an AI agent makes tend to fit any product, and banning the usual defaults only moves the model to the next common choice. showpiece changes the order of the work instead.

- **Real references first.** Live sites the agent opened and measured, not a bundled style catalogue.
- **You pick before anything is built.** Two or three working HTML concepts with your real content. Each says what it gives up, and the board says which one leads on which question and when to pick another.
- **One signature move that comes from the product,** not decoration that fits anything.
- **Checked in a real browser** at 1440, 768 and 390 px, and judged by a reviewer who did not build it.

## How it works

![The showpiece flow: Brief, Scout, Concepts, Build and Review in order, a gate before each stage, the point where you pick one concept, and a loop from Review back to Build for fixes](docs/images/flow.svg)

| Step | What happens | Leaves |
|---|---|---|
| 1. `brief` | Reads your project, then asks at most 5 questions a round, each with a recommended answer | `BRIEF.md` |
| 2. `scout` | Keeps 6 to 8 real sites as cards, each with the one idea worth taking | `REFERENCES.md` |
| 3. `concepts` | Draws 2 or 3 HTML concepts that differ on at least 4 of 6 axes, then compares them: what each gives up, which leads on which question, and when to pick another | `concepts/` |
| 4. Pick | You choose in your own words. A mix is fine | `DIRECTION.md` |
| 5. `build` | Builds it in your stack, signature move first, every state with sample data | your code |
| 6. `review` | Captures, measures and scans it, and a fresh reviewer judges it. A reason written after the build does not excuse a finding. Up to 3 rounds of fixes | `REVIEW.md` |

A gate script opens each stage and stops while a required section is still empty.

![The landing page at phone width, one frame per step: Ask, Scout, Draw three, You pick, Build and Check](docs/images/landing-story.png)

![The comparison board of the demo job: three concepts for a fictional kiln sensor side by side, each with its trade-off and build risk, and under them which concept leads on each question, the recommendation and when to pick another](docs/images/concept-board.png)

![Concept A of the demo job captured at 1440, 768 and 390 px wide and set side by side](docs/images/review-captures.png)

From the top: the six steps as the landing page plays them on a phone, the comparison board from [examples/demo-job](examples/demo-job/), and review's captures at three widths.

## Install

```text
# Claude Code, inside a session
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

```bash
# Claude Code or Codex, from your project folder (add -g for every project)
npx skills add sh5623/showpiece -a claude-code
npx skills add sh5623/showpiece -a codex
```

Then ask for a screen as you normally would, for example "design a landing page for our kiln sensor". In Codex you can also type `$showpiece`. Details: [claude-code.md](skills/showpiece/references/agents/claude-code.md) · [codex.md](skills/showpiece/references/agents/codex.md).

## Requirements

- **Node 20 or later.** The scripts use only Node's standard library.
- **Playwright with Chromium** for the browser checks: `npm i -D playwright && npx playwright install chromium`. A project with `@playwright/test` already has Playwright. The agent asks before installing it. Without it the review is reduced and never called a pass.
- **Web access** helps scout. Without it the agent works from the references you give it.

## What it leaves in your project

A job folder, `.showpiece/<job>/`, with `BRIEF.md`, `REFERENCES.md`, `concepts/`, `DIRECTION.md`, `direction.json`, `chosen/` and `REVIEW.md`. The screenshot folders `refs/` and `captures/` are added to `.gitignore`. Keep `DIRECTION.md` and `direction.json` if later screens should follow the same direction.

## What it does not do

- showpiece does not generate images, video or 3D models. A missing asset goes into `ASSET-ORDER.md` and the build uses a labeled placeholder.
- No Figma, no native mobile apps and no back end (servers, databases, sign-in).
- It installs nothing without asking first.

## Agent support

Claude Code and Codex are the main targets. Cursor and Gemini CLI are listed by the installer (`-a cursor`, `-a gemini-cli`) but not verified end to end. Other agents that read `SKILL.md` folders can copy `skills/showpiece/`.

## License

MIT, see [LICENSE](LICENSE). The repository ships no fonts, no third-party code and no captures of other people's sites. Check the current license of anything the [library](skills/showpiece/library/) names before you use it; `REVIEW.md` records what each build brings in.

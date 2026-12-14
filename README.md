# showpiece

[한국어](README.ko.md)

**A design skill for AI coding agents. It asks, studies real sites, draws two or three concepts, builds only the one you pick, and checks it in a browser.**

[![The showpiece landing page: the headline "Pick before it's built." next to a live concept and a note from each stage](docs/images/landing.png)](https://vibe-app-omega.vercel.app/showpiece)

**[See the landing page →](https://vibe-app-omega.vercel.app/showpiece)**, made with showpiece itself · [Install](#install) · [Demo job](examples/demo-job/)

**Status: pre-release.** The repository is public and the install commands work. v0.1.0 stays a pre-release until both tasks in [evals/](evals/) pass.

## Why

Screens an AI agent makes tend to look like they could belong to any product. Banning the usual defaults does not fix that, because the model moves on to the next most common choice. showpiece changes the order of the work instead.

- **Real references first.** Live sites the agent opened and measured, not a bundled style catalogue.
- **You pick before anything is built.** Two or three working HTML concepts with your real content, side by side.
- **One signature move that comes from the product,** not decoration that would fit any product.
- **Checked in a real browser.** Measured at 1440, 768 and 390 px, then judged from screenshots by a reviewer who did not build it.

## How it works

![The showpiece flow: Brief, Scout, Concepts, Build and Review in order, a gate before each stage, the point where you pick one concept, and a loop from Review back to Build for fixes](docs/images/flow.svg)

| Step | What happens | Leaves |
|---|---|---|
| 1. `brief` | Reads your project, then asks at most 5 questions a round, each with a recommended answer | `BRIEF.md` |
| 2. `scout` | Opens real sites and keeps 6 to 8 as cards, each with the one idea worth taking | `REFERENCES.md` |
| 3. `concepts` | Draws 2 or 3 HTML concepts that differ on at least 4 of 6 axes, on one comparison board | `concepts/` |
| 4. Pick | You choose in your own words. A mix is fine | `DIRECTION.md` |
| 5. `build` | Builds it in your stack, signature move first, every state with sample data | your code |
| 6. `review` | Captures, measures and scans the result, and a fresh reviewer judges it. Up to 3 rounds of fixes | `REVIEW.md` |

Each stage starts with `scripts/gate.mjs`, which stops while a required section is still empty.

![The landing page at phone width, one frame per step: Ask, Scout, Draw three, You pick, Build and Check, each with the timeline at the bottom](docs/images/landing-story.png)

The landing page plays these steps as one scroll story, shown here at phone width.

![The comparison board of the demo job: three concepts for a fictional kiln sensor side by side](docs/images/concept-board.png)

The comparison board from [examples/demo-job](examples/demo-job/): three concepts for Conelark, a kiln sensor made up for the demo.

![Concept A of the demo job captured at 1440, 768 and 390 px wide and set side by side](docs/images/review-captures.png)

Review captures the build at the three widths, with and without reduced motion.

## Install

**Claude Code**, as a plugin inside a session:

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

Or `npx skills add sh5623/showpiece -a claude-code` from your project folder.

**Codex**

```bash
npx skills add sh5623/showpiece -a codex
```

Add `-g` to install for every project. Then ask for a screen as you normally would, for example "design a landing page for our kiln sensor" or "review our settings screen". In Codex you can also type `$showpiece`. More detail: [claude-code.md](skills/showpiece/references/agents/claude-code.md) · [codex.md](skills/showpiece/references/agents/codex.md).

## Requirements

- **Node 20 or later.** The scripts use only Node's standard library.
- **Playwright with Chromium**, for the browser checks only. Nothing installs it automatically, and the agent asks before it does. Without it you get a reduced review, and the result is never called a pass.

  ```bash
  npm i -D playwright && npx playwright install chromium
  ```

- **Web access** helps scout. Without it the agent works from the references you give it.

## What it leaves in your project

```text
.showpiece/<job>/
  BRIEF.md  REFERENCES.md  concepts/  DIRECTION.md  direction.json
  chosen/   REVIEW.md      refs/      captures/
```

The built code goes where your project keeps its code. `refs/` and `captures/` are added to `.gitignore`. Keep `DIRECTION.md` and `direction.json` if later screens should follow the same direction.

## What it does not do

- showpiece does not generate images, video or 3D models. When an asset is missing, it writes `ASSET-ORDER.md` and builds with labeled placeholders.
- No Figma, no native mobile apps and no back end (servers, databases, sign-in).
- It never installs Playwright or a library without asking first.

## Agent support

| Agent | Status |
|---|---|
| Claude Code, Codex | Main targets |
| Cursor, Gemini CLI (`-a cursor`, `-a gemini-cli`) | Listed by the installer; not verified end to end |
| Other agents that read `SKILL.md` folders | Copy `skills/showpiece/`; not verified |

## License

MIT, see [LICENSE](LICENSE). The repository ships no fonts, no third-party code and no captures of other people's sites. Before you use anything the [library](skills/showpiece/library/) names, check its current license; `REVIEW.md` records what each build brings in.

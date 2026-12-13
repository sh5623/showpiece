# showpiece

[한국어](README.ko.md)

![The showpiece flow: Brief, Scout, Concepts, Build and Review in order, a gate before each stage, the point where you pick one concept, and a loop from Review back to Build for fixes](docs/images/flow.svg)

showpiece is a skill for AI coding agents that takes a web screen from request to reviewed code. The agent asks what it needs to know, studies real sites, draws two or three concepts that clearly differ, waits for you to pick one, builds it in your project and checks the result in a browser.

**Status: pre-release.** The GitHub repository is private for now, so the install commands below work only for accounts that have access to it.

## Why this exists

Ask an AI coding agent for a landing page or an app screen and you usually get something competent that could belong to any product. Put two of them side by side, swap the logos, and it is hard to say which product each one was made for. People have learned to spot this look at a glance, and they read it as "an AI made this".

Most design skills try to fix it with a list of things not to do, a catalogue of prepared styles to choose from and a linter that flags known patterns. Banning a default does not produce a design, though. The model moves on to the next most common choice. Rule out the purple-to-blue gradient, the centered hero and Inter everywhere, and a second generation of defaults shows up: a cream background with a terracotta accent, a large italic serif headline with one word set apart, small uppercase monospace labels with wide letter spacing. A page that passes the linter has avoided the mistakes on the list. That is the floor. It says nothing about whether the page is good, or whether it suits the product.

What these approaches leave out matters more than what they forbid. The direction comes from a bundled catalogue or from the model's memory, not from real sites the agent has opened and read. You get one finished result and never see two or three clearly different directions side by side; if the agent considered alternatives, it chose among them on its own. The questions about the product are few, or skipped, so decisions such as the one thing the page should be remembered for are filled in by guesswork. And every check looks for something that should be absent. None of them asks whether the screen has a moment that comes from the product, or whether its direction fits the product at all.

My own projects point the same way. The ones that turned out well all followed one order: collect real references, draw a few concepts that clearly differ and carry the real content, let the person who asked pick one, build that one, then open it in a browser and check it. The ones that went badly started from a single direction described in words, went to code with no choice in between, and ended in a long run of revision requests.

Well-made sites also share more than their surfaces suggest. Take a few apart, for example [Dust](https://slush.dust.tt), [Origin](https://useorigin.com), [Hex](https://anoma.ly/hex/), [Fontsight](https://fontsight.xyz), [brand.ai](https://brand.ai), [Plnty](https://plnty.app) and [Incólume](https://incolume.mx), and the same habits keep coming up:

- One signature move that acts out what the product does, instead of decorative 3D or gradients. A dictation app shows speech turning into typed text; a font finder lets you point at text and see its typeface.
- Two or three typefaces with separate jobs: one with character for display, a neutral one for reading, often a monospace for labels and figures.
- A large step in size between headings and body text, with headings set tight.
- A neutral base and at most one accent color. More color, where there is any, fills whole sections or comes from the product's own images.
- A different layout from one section to the next, instead of one card grid repeated down the page.
- Real material on screen: the product itself, specific numbers, widgets that work. No icon grids and no vague claims.
- A motion budget: one entrance, one or two staged scroll scenes at most, and otherwise motion only in response to what the user does. On a phone the staging gets simpler and the signature move stays.

So showpiece is a procedure, not a set of rules. Scripts hold the stages in order, and nothing is built until you have picked a concept in your own words. The list of common defaults is used only on work that already exists, never as a guide for drawing. The finished screens are measured in a real browser, and a reviewer who did not build them judges them from screenshots against questions drawn from the habits above.

## What is different

- **The order is enforced.** Every stage leaves a file in a job folder. The next stage starts by running `scripts/gate.mjs`. It stops while a required section is empty or still says `_TODO_`, and names the missing section and the stage to go back to.
- **You choose between drawn concepts.** Not descriptions or mood boards: two or three working HTML pages with your real content, on one comparison board. A script compares the six axis values each concept declares and sends back any pair that differs on too few of them. Each concept also names the references it borrows from and what it adds of its own.
- **What was added gets checked, not only what was avoided.** The first three pass questions ask whether the first view shows the product at work, whether there is exactly one signature move, and whether that move would make sense on any other product. If it would, the answer is No.
- **Numbers are measured, not assumed.** Contrast, heading scale, the share of accent color, motion timing, tap targets and sideways overflow are read from the rendered page at 1440, 768 and 390 px. A value outside the default is marked `needs-reason`: fix it, or write down why the chosen direction keeps it.
- **The list of common patterns comes last.** It is never given to the agent while it draws. A scan runs on the finished concepts to label them on the board, so you choose knowing what each one contains, and again on the built code. Patterns you accepted with your choice are left alone.

## How it works

A job runs in six steps. Each step names the file it leaves in the job folder.

1. **`brief`.** The agent reads your project first (its stack, existing tokens and screens) and asks you only for the decisions it cannot find there: at most 5 questions a round, at most 3 rounds, each question with a recommended answer. It writes `BRIEF.md`: what the product does in one verb, who uses the screen and how often, the screens and their states, the mood, and which assets exist.
2. **`scout`.** It opens real, live sites, yours first, then ones it finds, and keeps 6 to 8 as short cards in `REFERENCES.md`, each with the one idea worth taking and where your content would go in it. When nothing usable turns up, it says so and why.
3. **`concepts`.** It draws two or three concepts as single HTML pages with your real content and a working signature move. A script checks that any two of them differ on at least 4 of 6 axes (layout, type voice, color anchor, kind of signature move, density, motion level) and builds the comparison board.

   ![The comparison board of the demo job: three concepts for a fictional kiln sensor side by side, a working firing chart, poster numerals that slump like kiln cones, and a dark scroll story of one firing](docs/images/concept-board.png)

   This board comes from [examples/demo-job](examples/demo-job/): three concepts for Conelark, a kiln sensor made up for the demo. Open the concept pages in a browser to try each signature move.
4. **Pick.** You choose, in your own words. A mix such as "B with A's type" is fine. Your words go into `DIRECTION.md`, the numbers the review will measure against go into `direction.json`, and a copy of the chosen concept goes into `chosen/`.
5. **`build`.** The chosen concept is built in your project's own stack, signature move first, then every screen and state in the brief, with sample data where no real data exists.
6. **`review`.** The screens are captured at three widths, with and without reduced motion. A script measures them, a scan looks for common patterns the chosen concept did not have, a reviewer who did not build the screens answers 12 pass questions from the captures, and the build is compared with the chosen concept. After at most 3 rounds of fixes, `REVIEW.md` says what passed, what is left and what was not checked.

   ![Concept A of the demo job captured at 1440, 768 and 390 px wide and set side by side](docs/images/review-captures.png)

   The first view of concept A from the demo job at the three widths that review captures.

Not every job runs every step. If a direction already exists, the agent extends it with one concept in that direction. If your project already has a design of its own, it drafts the direction from your screens and asks whether to keep it. You can ask for a review of existing screens only, or tell it to skip the questions, in which case it fills the brief itself and marks its assumptions. You still pick the concept.

## Install

### Claude Code

As a plugin, inside a Claude Code session:

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

Or with the skills installer, from your project folder:

```bash
npx skills add sh5623/showpiece -a claude-code
```

This puts the skill in `.claude/skills/`. Add `-g` to install it for every project, in `~/.claude/skills/`.

### Codex

```bash
npx skills add sh5623/showpiece -a codex
```

The skill lands in `.agents/skills/showpiece/`, or with `-g` in `~/.agents/skills/showpiece/`. Restart Codex if it does not show up. To install by hand, copy `skills/showpiece/` into one of those folders.

The installer links the skill folder by default; add `--copy` to copy it instead. The scripts work either way. More detail for each agent is in [claude-code.md](skills/showpiece/references/agents/claude-code.md) and [codex.md](skills/showpiece/references/agents/codex.md).

### Start a job

Ask for a screen as you normally would, for example "design a landing page for our kiln sensor" or "review our settings screen". The agent picks the skill up from its description. In Codex you can also type `$showpiece`.

## Requirements

- **Node 20 or later.** The gate and the other scripts use only Node's standard library.
- **An agent that can run shell commands** and read and write files in your project.
- **Playwright with Chromium, for the browser checks only.** `capture.mjs` and `measure.mjs` use it to screenshot and measure pages: scout captures references with it, build checks the signature move once, and review captures and measures the result. Nothing installs it automatically. When it is missing, those two scripts exit with code 3 and print the install steps, and the agent asks you before running them:

  ```bash
  npm i -D playwright
  npx playwright install chromium
  ```

  If you decline, review falls back to a reduced review. The pattern scan still runs and the agent checks the code against the pass questions, but the report opens with "Browser review was not done." and never calls the result a pass.
- **Web access** helps scout find live references. Without it the agent works from the references you give it and says that no search was done.

## What it leaves in your project

Each job gets a folder in your project. A job is a set of screens whose direction is decided together, such as one landing page, or an app with several screens.

```text
.showpiece/<job>/
  BRIEF.md         what to build, for whom, under which constraints
  REFERENCES.md    the adopted references, or why there are none
  refs/            screenshots of reference sites
  concepts/        the concepts and the comparison board, concepts/index.html
  DIRECTION.md     the chosen direction, with your own words
  direction.json   the numbers the review measures against
  chosen/          a copy of the chosen concept
  ASSET-ORDER.md   assets you need to supply, only when some are missing
  REVIEW.md        what passed, what is left, what was not checked
  captures/        screenshots of the built screens, one folder per review round
```

The built code goes where your project keeps its code, in its own stack. On the first job the agent adds two lines to your `.gitignore`, because `refs/` holds captures of other people's sites and neither folder should be committed:

```text
.showpiece/*/refs/
.showpiece/*/captures/
```

The rest of the folder is yours to keep or delete. Keep `DIRECTION.md` and `direction.json` if later screens should follow the same direction; the agent reads them to extend it.

## What it does not do

- showpiece does not generate images, video or 3D models. When the direction needs one you do not have, the agent writes `ASSET-ORDER.md` (the scene, size and format, count, mood and where to get it), builds with labeled placeholders of the right size, and tells you which parts are placeholders.
- No Figma. It neither reads designs from Figma nor writes to it.
- No native mobile apps. It designs web screens, phone widths included.
- No back end. Servers, databases and sign-in are out of scope. The functions you ask for work on screen, with sample data where there is no real data.
- It never installs Playwright on its own. Before it adds a library to your project, it tells you the name, the reason and the license.
- It does not call or depend on other design skills.

## Agent support

The skill uses the Agent Skills layout: one folder with a `SKILL.md`, stage files read when they are reached, and Node scripts. The skill files never name a particular agent's tools; what differs between agents is in [references/agents/](skills/showpiece/references/agents/).

| Agent | Install | Status |
|---|---|---|
| Claude Code | Plugin, or `npx skills add sh5623/showpiece -a claude-code` | Main target |
| Codex | `npx skills add sh5623/showpiece -a codex` | Main target |
| Cursor | `npx skills add sh5623/showpiece -a cursor` | Listed by the installer; not verified end to end |
| Gemini CLI | `npx skills add sh5623/showpiece -a gemini-cli` | Listed by the installer; not verified end to end |
| Other agents that read `SKILL.md` folders | Copy `skills/showpiece/` to where the agent looks | Not verified |

A release is judged by the two tasks in [evals/](evals/): [an app screen](evals/task-1-app.md) and [a landing page](evals/task-2-landing.md). Both run in Claude Code, and the first also runs in Codex CLI. These runs have not been done yet for this pre-release.

When an agent lacks a capability, the skill says what to do instead. Without sub-agents, the review is a separate pass that rereads only the captures, the brief, the direction and the chosen concept. Without a browser, it is the reduced review described above. Without web search, scout works from your references. Whatever could not run is named in the report.

## License and third-party material

showpiece is released under the [MIT License](LICENSE).

It ships no fonts, no code from other component libraries and no captures of other people's sites. The files in [library/](skills/showpiece/library/) name fonts, icon sets, motion and component libraries, reference galleries and asset services, with links and the license or terms as read on the date given in each entry. The type atlas lists only fonts under OFL-1.1, Apache-2.0, MIT or Ubuntu-1.0, each checked at its official source, and fonts load from their own sources, never from this repository.

Licenses and terms change. Before you use anything the library names, check its current license or terms yourself, and follow the terms of each gallery and asset service you visit. During a job the agent records the license of everything the build brings in under `Licenses` in `REVIEW.md`.

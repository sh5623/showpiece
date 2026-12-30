# showpiece

[한국어](README.ko.md)

**Pick a design. Mix it live. Check what still works after the build.** Claude Code or Codex turns one brief into two or three working web designs. Try the same task in each, choose a direction and verify the interactions you approved.

[**Open the live mix**](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html) · [Download the HTML](https://github.com/sh5623/showpiece/releases/download/v0.2.0/shop.html) · [Install](#install) · [Project site](https://seungho-apps.vercel.app/showpiece) · [Evals](evals/)

[![The open pocket on design B with A’s type and colors. The 5 L Lake still costs $86 and stays sold out.](docs/images/live-mix.png)](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html)

## Live mix and behavior replay

[**New in v0.2.0**](https://github.com/sh5623/showpiece/releases/tag/v0.2.0) · Try the [Switch sling board](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html) in your browser or save it for offline use. The board needs no server or agent. [View the source](examples/sling/concepts/index.html).

1. In **B**, open the zipper with a click, Enter or Space. Try **5 L** to pack a camera. Choose **Lake** and look for **$86**, **Sold out** and an available alternative.
2. Click **Pick B**. Choose **A** for type and colors. Switch between **Original** and the mix, then try **Mobile**. The bag selection stays put.
3. **Save HTML** exports the design at its starting state. **Copy reply** includes the choices your agent can reproduce exactly. Confirm the result before implementation.

[Compare the working and broken builds](https://seungho-apps.vercel.app/showpiece#replay). Both say “Sold out.” Only one disables the button. To reproduce the comparison, run the following from a clone with Playwright and Chromium installed. It records the sample selection, checks a separate implementation and repeats the check on a deliberately broken copy. Open the printed reports to see which step changed. The example runs in a temporary directory.

```bash
node scripts/demo-replay.mjs
```

[Author a mixable concept](skills/showpiece/references/live-mix.md) · [Choose interactions to replay](skills/showpiece/references/behavior.md) · [Example plan](examples/sling/behavior.json)

Open **Compare states** from the command output. Switch to **390 px** and choose **Step 5**. Which design makes the sold-out choice and the way back obvious? Try **Step 13** to check the receipt and Undo. You can put a local reference image beside both designs. It stays in that tab.

For your own job, run [the private comparison](skills/showpiece/references/compare-states.md) on trusted, self-contained concepts with sample data. Captures stay separate from the shareable board.

Only declared typography and color roles travel between designs. Older boards can still draft requests. Replay covers the written scenarios on trusted local fixtures at two widths. Missing evidence leaves a check unverified.

### What should someone remember?

In the [Korean film festival study](https://seungho-apps.vercel.app/showpiece-assets/demo/intermission.html), add **구름 우편국** and **스텝**. The poster changes to show the five minutes between them. Try **강이 잠든 뒤** to see where the timings conflict. Both this study and the sling use the product itself to shape the interaction. See [how to critique a direction](skills/showpiece/references/art-direction.md).

## Try the Conelark demo

[![Three designs for the same kiln firing.](docs/images/concept-board.png)](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html)

[Try it in your browser](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html) or [download the single HTML file](https://github.com/sh5623/showpiece/releases/latest/download/showpiece.html) and open it locally. No agent or server required. Web fonts need a connection. [View the current source](examples/demo-job/concepts/index.html).

1. In **A**, click **Stall** to see the kiln fall behind schedule.
2. Enlarge **B** and drag the heat slider. Scroll inside **C** to follow the same firing overnight.
3. Choose **Pick B**, set **Typography from** to **A** and compare with **Original**. The heading and body change while the bending numerals keep their signature lettering. Use **Copy reply** to send the choice to your agent.

Conelark is a fictional product. Its [brief](examples/demo-job/BRIEF.md) is the only source in this example. For your own project, showpiece records the references it could inspect and what it borrowed from each.

## Offline examples

[Download the offline ZIP](https://github.com/sh5623/showpiece/releases/download/v0.2.0/showpiece-offline-boards.zip) with five boards and the standalone festival poster, or open a board below. The shopping board supports live mixing. The other four boards draft text requests. Each board contains two working concepts in a single HTML file. They use system fonts and run offline after download. All actions use sample data.

| Board | Try this | Brief |
|---|---|---|
| [Dispatch · 한국어](https://seungho-apps.vercel.app/showpiece-assets/boards/dispatch.html) | Filter to late deliveries, reassign M-44 and undo it while filtered. | [Dispatch](evals/blind/dispatch.txt) |
| [Shopping](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html) | Compare the two prices. Try 5 L in Lake, then switch to Clay. | [Shopping](evals/blind/shop.txt) |
| [Film festival · 한국어](https://seungho-apps.vercel.app/showpiece-assets/boards/festival.html) | Save the first film, then try adding the overlapping screening. | [Film festival](evals/blind/festival.txt) |
| [Ferry routes](https://seungho-apps.vercel.app/showpiece-assets/boards/transit.html) | Turn on Bikes only and follow the new route. | [Ferry routes](evals/blind/transit.txt) |
| [Visual learning](https://seungho-apps.vercel.app/showpiece-assets/boards/learn.html) | Add two sixths to the starting fraction and check the result. | [Visual learning](evals/blind/learn.txt) |

## Install

Choose one route. In a Claude Code session, install the plugin with these commands.

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

Already using the plugin from this marketplace? Update it from your terminal and restart Claude Code.

```bash
claude plugin marketplace update showpiece
claude plugin update showpiece@showpiece
```

Or run the line for your agent in your project folder. Add `-g` to install for all projects.

```bash
npx skills add sh5623/showpiece -a claude-code
npx skills add sh5623/showpiece -a codex
```

Try this in a new project. You can also invoke `$showpiece` in Codex.

```text
Use showpiece to design a booking page for a community pottery studio.
Show two working concepts with sample classes, open seats and a waitlist.
Give me the comparison board only. Stop before implementation.
```

[Claude Code setup](skills/showpiece/references/agents/claude-code.md) · [Codex setup](skills/showpiece/references/agents/codex.md)

To compare outputs under the same brief, use the [blind evaluation protocol](evals/blind/README.md). The [offline product suite](evals/blind/README.md#offline-product-suite) covers dispatch, shopping, film schedules, transit and visual learning. It separates first impressions from interaction checks and keeps the answer key out of the review folder.

## How it works

![The showpiece flow: Brief, Scout, Concepts, Build and Review in order, a gate before each stage, the point where you pick one concept, and a loop from Review back to Build for fixes](docs/images/flow.svg)

| Step | What happens | Leaves |
|---|---|---|
| 1. `brief` | Reads your project, then asks at most 5 questions a round, each with a recommended answer | `BRIEF.md` |
| 2. `scout` | Studies 6 to 8 real sites when access permits. With limited access, records what was actually available and why | `REFERENCES.md` |
| 3. `concepts` | Draws 2 or 3 HTML concepts that differ on at least 4 of 6 axes, then compares them: what each gives up, which leads on which question, and when to pick another | `concepts/` |
| 4. Pick | Confirm a design or a mix. For interactive jobs, record the chosen behavior | `DIRECTION.md`, `chosen/`, `behavior.lock.json` when recorded |
| 5. `build` | Builds it in your stack, signature move first, every state with sample data | your code |
| 6. `review` | Starts with an unscored design critique. Replays the approved scenarios and checks the rendered screens. Up to 3 rounds of fixes | `REVIEW.md` |

The agent checks each stage before moving on. The final concepts check verifies the comparison, reference names, trade-offs, risks and pattern scan, then embeds the previews in `concepts/index.html`. To rebuild the sample from a clone, run the following command with Node 20 or later.

```bash
node skills/showpiece/scripts/concepts-check.mjs examples/demo-job --ready
```

![Concept A captured at 1440, 768 and 390 px wide](docs/images/review-captures.png)

[The project site](https://seungho-apps.vercel.app/showpiece) was made with showpiece. Watch the walkthrough or [see the six steps at phone width](docs/images/landing-story.png).

https://github.com/user-attachments/assets/a058844e-c6bf-4b27-b0ed-7654d4028c04

## Requirements

- **Node 20 or later.** The non-browser scripts use the standard library.
- **Playwright with Chromium** for the browser checks: `npm i -D playwright && npx playwright install chromium`. A project with `@playwright/test` already has Playwright. The agent asks before installing it. Without it the review is reduced. A planned replay needs Chromium to record an approved baseline before implementation.
- **Web access** helps scout. Offline, showpiece can use local examples or screenshots. With none, it derives the alternatives from the brief and records the gap.

For offline work, specify “Use system fonts, keep everything local and show me the concepts only.” If Chromium is available, the agent can capture both first views without loading external resources. To check an existing job yourself, replace the example folder and text below. Repeat `--expect` for each short phrase that should be visible before a decision.

```bash
node skills/showpiece/scripts/preview.mjs ".showpiece/my-job" --offline --expect "May"
```

Use `--expect-id join` to check the form itself when a header link has the same wording. The report flags attempted web requests and text it could not locate in the first viewport. Check the screenshots too. Text broken across elements may be missed, and a matching string can still be covered or hard to read.

## What it leaves in your project

A job folder, `.showpiece/<job>/`, with `BRIEF.md`, `REFERENCES.md`, `concepts/`, `DIRECTION.md`, `direction.json`, `chosen/` and `REVIEW.md`. Interactive jobs keep `behavior.json` and the approved `behavior.lock.json` together. A board contains the full concept HTML and the notes you see on it. Review it for private content before sharing. The screenshot folders `refs/` and `captures/` are added to `.gitignore`. Keep `DIRECTION.md` and `direction.json` if later screens should follow the same direction.

## What it does not do

- showpiece does not generate images, video or 3D models. A missing asset goes into `ASSET-ORDER.md` and the build uses a labeled placeholder.
- No Figma, no native mobile apps and no back end (servers, databases, sign-in).
- It installs nothing without asking first.

## Agent support

Claude Code and Codex are the main targets. Cursor and Gemini CLI are listed by the installer (`-a cursor`, `-a gemini-cli`) but not verified end to end. Other agents that read `SKILL.md` folders can copy `skills/showpiece/`.

## License

MIT, see [LICENSE](LICENSE). The repository ships no fonts, no third-party code and no captures of other people's sites. Check the current license of anything the [library](skills/showpiece/library/) names before you use it; `REVIEW.md` records what each build brings in.

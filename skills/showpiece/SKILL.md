---
name: showpiece
description: Design or review web interfaces, landing pages and dashboards. Compare interactive HTML concepts side by side, explain the trade-offs, and wait for the user to pick or mix designs before implementation. Mix typography and colors in place, then replay approved interactions against the local implementation. Follow brief, scout, concepts, build and browser review. Use for visual design decisions and UI critiques. Skip routine bug fixes without a design request.
---

# showpiece

Start from what the user wants visitors to do. Make the design decision tangible with working HTML previews, then build the chosen direction in the project's front end. Use sample data where needed. Servers, databases and sign-in are out of scope.

**If the user asks for concepts only**, deliver the checked comparison board and stop there. A later choice can refine that board. Start implementation only when the user requests it.

New concepts share [live design roles](references/live-mix.md) so the user can try type and color changes without restarting the screen. For interactive work, describe key outcomes in [a behavior plan](references/behavior.md) before the pick. Record the confirmed concept, then replay the same plan against the implementation.

Before recommending a design, [compare the same moment](references/compare-states.md) across candidates. Use a relevant shipped page or the strongest local example to challenge the weakest direction. Check the changed and recovery states at phone width.

For a creative critique or current design references, start with [an unscored first look](references/art-direction.md). Give a clear opinion about the work before applying the checklist. Distinguish published projects from forecasts.

## Pick a path

Read the request and look at the project, then pick one path.

| Path | When | Stages |
|---|---|---|
| New screen | A new page or screen, and no direction exists yet | brief → scout → concepts → build → review |
| Extend | A `.showpiece/<job>/DIRECTION.md` with the user's choice already exists and the new screens follow that direction | brief (short) → concepts (one concept drawn in the existing direction) → build → review |
| Existing design | No `DIRECTION.md`, but the project already has screens with a design of their own | brief, where you draft a `DIRECTION.md` from the existing screens and ask the user to keep it or explore a new direction. Keep → Extend. Explore → New screen. |
| Review only | The user asks you to evaluate screens that already exist | review |
| Fast | The user tells you to go ahead without questions | brief (you fill it and mark your assumptions) → scout → concepts → build → review |

Take the first rule that matches:

1. The user wants an evaluation of existing screens and nothing built → **Review only**.
2. A `DIRECTION.md` with a quoted `User's choice` exists under `.showpiece/` and the user wants more screens in that direction → **Extend**. If the user asks for a new direction, use **New screen**.
3. The project has screens with their own fonts, colors and layout, but no `DIRECTION.md` → **Existing design**.
4. The user tells you to skip the questions → **Fast**.
5. Anything else → **New screen**.

Tell the user in one line which path you took and why. Fast changes only how the brief is filled. Every path that builds requires a pick. Review only never asks for one.

## The job folder

A job is a set of screens whose direction is decided together: one landing page, or an app with several screens. Each job gets its own folder in the user's project. The job name may contain spaces or non-Latin letters, so always quote the path in commands.

```
.showpiece/<job>/
  BRIEF.md         brief     what to build, for whom, under which constraints
  REFERENCES.md    scout     adopted references, or why there are none
  refs/            scout     captures of reference sites (never commit)
  concepts/        concepts  previews, comparison and a portable index.html after --ready
  DIRECTION.md     concepts  the chosen direction, with the user's own words
  direction.json   concepts  the numbers the review measures against
  chosen/          concepts  a copy of the chosen concept
  selection.json   concepts  recipe from the user's reply, when supplied
  behavior.json    concepts  actions and expected outcomes for an interactive job
  behavior.lock.json  pick   results bound to the approved page and plan
  ASSET-ORDER.md   build     assets the user must supply (only when some are missing)
  REVIEW.md        review    results and what is left
  captures/        review    screenshots of the built screens, and of existing ones from brief (never commit)
```

Start each file from its template: [BRIEF.md](templates/BRIEF.md), [REFERENCES.md](templates/REFERENCES.md), [DIRECTION.md](templates/DIRECTION.md), [direction.json](templates/direction.json), [REVIEW.md](templates/REVIEW.md). Keep the `##` headings exactly as they are, because the gate finds sections by heading. The text under a heading may be in the user's language.

When you create the first job, add these lines to the project's `.gitignore`. The two folders hold captures of other people's sites and screenshots, which must never be committed:

```
.showpiece/*/refs/
.showpiece/*/captures/
```

## Gates

Every stage after brief starts by running its gate:

```
node <skill dir>/scripts/gate.mjs <stage> <job dir>
```

`<skill dir>` is the folder that holds this file. `<stage>` is `scout`, `concepts`, `build` or `review`. Quote `<job dir>`. The gate checks that the files the earlier stages produce exist and that their required sections are filled.

- **Exit 0** prints `OK <stage>`. Go on with the stage.
- **Exit 1** prints one `MISSING <file>#<section>` line per gap and then `GO BACK TO: <stage>`. Stop. Tell the user what is missing and that you are going back to that stage, then go back and do that stage's work. Never fill a section with filler just to pass. A section counts as empty while it still contains `_TODO_` or holds nothing but HTML comments.
- **Exit 2** means the command was wrong. Fix the stage name or the job path and run it again.

Run the scripts from the root folder of the user's project: the capture and measure scripts use the Playwright installed there before any other, including the one that comes with `@playwright/test`.

Brief has no gate because it is the first stage. Review only skips the gate; [stages/review.md](stages/review.md) explains how to start without the earlier files.

The gate only works if you run it. Skipping it is the failure this skill exists to prevent.

## Non-negotiables

1. **Never build before the user has picked a concept.** Show the concepts with your comparison and your recommendation, and wait until the user chooses in their own words. Fast still requires a pick. The board can draft a reply, but only a choice the user sends counts.
2. **One signature move per screen.** A screen gets at most one memorable move, and only the primary screen needs one. Everything around it stays quiet.
3. **Never copy a reference whole.** Take one specific idea from each reference and say where it came from. Use other people's code, fonts and images only through their own install method and license.
4. **Never report a check as passed when it did not run.** If a browser, Playwright or a script was missing, name the checks you could not run.
5. **Never justify after the fact.** A departure from a default stays only when its reason was on record when the decision was made: in the brief, in the chosen concept or in the direction. In review, never edit the direction so that a check passes. [design-judgment.md](library/design-judgment.md) says what counts as a record.

## Stages

Read each stage file when you reach that stage, not all at once.

| Stage | File | Produces |
|---|---|---|
| 1. brief | [stages/brief.md](stages/brief.md) | `BRIEF.md` |
| 2. scout | [stages/scout.md](stages/scout.md) | `REFERENCES.md`, `refs/` |
| 3. concepts | [stages/concepts.md](stages/concepts.md) | `concepts/`, `DIRECTION.md`, `direction.json`, `chosen/` |
| 4. build | [stages/build.md](stages/build.md) | the code in the user's project, `ASSET-ORDER.md` when assets are missing |
| 5. review | [stages/review.md](stages/review.md) | `REVIEW.md`, `captures/` |

Each stage file opens with its gate (brief opens with "Before you ask") and ends with "Hand off", which names the next stage file. Review is the last stage, so its "Hand off" says what to tell the user instead.

## When the agent lacks a capability

Agents differ. Check what you have and follow this table. Whatever you cannot do, say so in your report instead of presenting the result as complete.

| Missing | What to do |
|---|---|
| No sub-agents | Run the review as a separate pass: reread only the captures, `BRIEF.md`, `DIRECTION.md` and the chosen concept, and judge against the checklist before you look at the code. |
| No browser | Do the reduced review and list the checks that could not run. Never mark them passed. A planned replay needs Chromium to record the approved baseline before build. If unavailable, keep the board and report the blocked step. |
| No web search or limited access | In [scout](stages/scout.md), use the available material and record the gap. Keep a partial set of real cards. With none, derive alternatives from the task itself. |

Install commands, the way to ask the user, the way to open a local page and Playwright setup for each agent are in [references/agents/](references/agents/): [claude-code.md](references/agents/claude-code.md), [codex.md](references/agents/codex.md), [other-agents.md](references/agents/other-agents.md).

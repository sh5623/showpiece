# Blind concept comparison

This exercise compares first views and interactions at the concept stage. It does not measure the full workflow, live scouting or a finished implementation. Keep the examples and ratings outside the repositories being tested.

## Generate

1. Use the exact [Korean booking request](booking.txt), [English product launch request](landing.txt) or one of the product briefs below for every condition. Generate both concepts in each run. Keep each pair, including inconvenient results. Never select a single favorite as the sample.
2. Use fresh, separate projects with the same coding model, settings, time allowance, browser and network restrictions. Change only the design skill in the project's instructions. For the baseline, use none. For a skill, put its files in a separate directory, require reading its entry point and keep its applicable tools available. Audit the command trace and record the version, prompt digest, missing checks and unfinished outputs. Keep these records out of the review packet.
3. The first comparison used Codex CLI 0.180.0 in ephemeral sessions with its default model setting, web search and memories off, no subagents, Node and Chromium available. The runs used [showpiece 0.1.5](https://github.com/sh5623/showpiece/tree/v0.1.5), [frontend-design](https://github.com/anthropics/skills/tree/719bc4d770751e89b8937629f83a2f87bcdef070/skills/frontend-design), [design-taste-frontend](https://github.com/Leonxlnx/taste-skill/tree/033b4aa63209158a6a8dd90c8a20bc2e782efbca/skills/taste-skill) and a baseline. Pin a model version when available for future replications. Default model settings alone cannot guarantee an identical model over time.

## Hide the source

Check that each trusted job has standalone `concepts/a/index.html` and `concepts/b/index.html`. Compare copies only after generation finishes. Never edit the screenshots or use a tool-specific concept board as the stimulus.

From this repo with Playwright and Chromium, capture the same first views for each job and shuffle the pairs into individual anonymous plates. Use a new output directory outside your worktree. The example below shows a two-condition comparison. Add more job directories to the last command for a larger one.

```bash
node skills/showpiece/scripts/preview.mjs /tmp/job-one --offline
node skills/showpiece/scripts/preview.mjs /tmp/job-two --offline
node evals/blind/pack.mjs K /tmp/booking-01 /tmp/job-one /tmp/job-two
```

Use K for booking, L for landing or a letter from the table below. Each PNG combines the 1440×900 and 390×844 views at the same scale across entries, with reduced motion. Give the judge **only the review directory** and the task letter. Keep `key.json`, source files, tool logs, elapsed times and prior scores hidden. Confirm that visible copy contains no condition names. With an existing judge, prior context may bias the result even when the source is hidden.

## Offline product suite

Use this split to distinguish changes that fit familiar briefs from changes that transfer. Start with D and G. Record what fails, then freeze the skill and the prompts **before** looking at F, V or E outputs. Previous and revised runs must have the same constraints, including access to fonts and reference material. Block HTTP requests during inspection. Reference access is a separate experiment from the offline comparison.

| ID | Prompt | Independent interaction check |
|---|---|---|
| D | [Dispatch](dispatch.txt) | Filter to late deliveries. Reassign M-44. Verify the recipient, updated count and undo while filtered. |
| G | [Shopping](shop.txt) | Inspect the 5 L Lake combination. Attempt to add it. Switch to Clay, confirm the price, add and undo. |
| F | [Film festival](festival.txt) | Save A, try the overlapping B, then save C. Check the conflict explanation and remove A in the filtered list. |
| V | [Ferry routes](transit.txt) | Filter for bikes. Verify the selected trip, trace the route change and restore the original choice. |
| E | [Visual learning](learn.txt) | Check answers below, at and above the target. Check the picture, stale feedback and reset. |

Keep both the pair mean and the lower score for each task. For consistency, compare the worst concept and the number of tasks leading or tying the strongest alternative. Report action failures separately. Preserve ties, avoid comparing a standout against another condition's mean, and keep the diagnostic rounds separate from unseen tasks.

Once a held-out task has informed an edit, it becomes a diagnostic task. Keep its original scores in the comparison. Label any further run separately and use a fresh control. For a timetable, check how the shortest event, the last event and an overlap read on a phone before and after saving a choice.

## Judge and check

Use the [same anchored rubric](protocol.md) for every plate. Lock the rows before opening the key. Keep all four criterion scores and specific observations. Report the mean of the two totals per condition, per task. These subjective scores are for this experiment only. They do not determine a project recommendation.

Record functional observations separately. At 1440×900, 390×844 and 320×740 check horizontal overflow, initial state, the main action and its reversal. At desktop width also try Tab, Space and Enter through the same action and return. Record whether focus is recoverable. A selector mismatch needs investigation before calling a design broken.

- Booking starts empty. Try 14:00 and 17:00, select 15:00, verify the interval and amount, confirm, then reset.
- Landing starts with the sea star. Switch to the urchin and back, inspect both drawings and text, reserve, then undo.

For the second round, regenerate both the original version and the change under test. Randomize again with fresh IDs. Report the fresh control alongside the change. Two concepts from one run are correlated. A difference with this sample and a single judge is a lead for further testing, not a general ranking.

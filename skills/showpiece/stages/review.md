# Stage 5: review

Check the built screens in four ways before calling them done. Two checks are measured by scripts and two are judged by looking. Fix what they find, or keep it when its reason was on record before the build, check again, and stop after at most 3 rounds. Then write `REVIEW.md` and tell the user plainly what passed, what is left and what was not checked.

## Gate

Run the review gate on the job folder:

```
node <skill dir>/scripts/gate.mjs review <job dir>
```

`<skill dir>` is the folder that holds `SKILL.md`, one level above this file. Quote `<job dir>`. It must print `OK review`. On exit 1, tell the user what is missing and go back to the stage it names, as "Gates" in [SKILL.md](../SKILL.md) describes. On the Review only path there is no gate: start with "Review only" below.

Then read, in the job folder:

1. `BRIEF.md`: above all `Screens`, `Required states`, `Stack and constraints` and `Failure conditions`.
2. `DIRECTION.md`: the signature move, the motion budget, the accepted patterns, the accepted cost, the measured heading ratio, and every number it sets differently from the defaults, with the reason.
3. `direction.json`: the numbers the measurements use, and `widths`, `acceptedPatterns` and `primaryScreen`.
4. The copy of the chosen concept that the concepts stage made. The fourth check compares the screens with it.
5. `REVIEW.md`: build filled its `Licenses` section. The rest is filled here.

## Capture

Compare the implementation at the same changed and recovery states as the approved concept. Use the [private captures](../references/compare-states.md) when they still match the selection. If the user mixed designs, inspect the actual approved mix. Check the result at the point of interaction before scrolling elsewhere.

For a job with a recorded selection, run [behavior replay](../references/behavior.md) against the current local implementation before taking the final captures. Repeat after fixes. A recorded baseline is only the reference. Only a fresh `preserved` report verifies covered behavior. Treat `different` as a defect and `unverified` as an open check. A review without a behavior plan must not claim behavior preservation.

Start the project's dev server. Check that the project's `.gitignore` has `.showpiece/*/captures/`, and add it if not. Then capture every screen listed under `Screens` in `BRIEF.md`, and each state from `Required states` that has its own address, such as a route or a query parameter that loads sample data for it. Run the script once per screen from the project's root folder, so that it uses the project's Playwright, with the round number in the folder name:

```
node <skill dir>/scripts/capture.mjs --url <local url> --out "<job dir>/captures/review-<round>/<screen>" --reduced-motion
```

- `--reduced-motion` takes a second set of screenshots with `prefers-reduced-motion` on, in folders whose names end in `-reduced`. Always add it: the reviewer compares the two sets.
- The default widths are 1440, 768 and 390. When `widths` in `direction.json` lists others, pass them, for example `--widths 1440,1024,390`.
- A section with scroll-driven staging (a pinned scene, a scrubbed timeline, an image sequence) needs denser captures. Find its scroll range in pixels and add `--dense-from <px> --dense-to <px>`, which captures every 100 px across that range.

The script ends in one of these ways:

- **Exit 0** prints the path of `manifest.json`, which lists every screenshot with its width, scroll position, whether reduced motion was on, and `waitUntil`: `networkidle`, or `load` when the shot was taken after the load fallback described under Exit 4.
- **Exit 3** means Playwright or its browser is missing, and the script prints how to install them. Offer the user that step, and never install anything without asking. After an install, run the command again. If the user declines or the install cannot be done here, go to "Reduced review" below.
- **Exit 4** means the page could not open. Check that the dev server is running and that the address is right, then run it again. The script waits until no request has been open for half a second, for at most 30 seconds. A page that keeps polling, or holds a request open as long polling and streamed responses do, never gets there; then the script opens it once more, waits for its load event and 6 more seconds, captures it, and prints one line on stderr saying so. Exit 4 after that means the page did not even finish loading.
- **Exit 2** means the command was wrong.

## The four checks

Run the four checks in this order, on every screen.

### 1. Measurements

```
node <skill dir>/scripts/measure.mjs --url <local url> --direction "<job dir>/direction.json" --out "<job dir>/captures/review-<round>/<screen>/measure.json"
```

It measures the rendered page at the widths in `direction.json` and prints one row per check, with its worst result across the widths, then a count. The checks are `contrast-body` (4.5:1), `contrast-large` (3:1), `heading-ratio`, `heading-line-height`, `font-family-count`, `accent-area`, `motion-duration`, `tap-target`, `overflow-x` and `reduced-motion`. The thresholds come from `direction.json`, and a field it leaves out takes the default. Each row has one status:

- `pass`: within the threshold.
- `needs-reason`: outside it. This is not a failure, and it is not settled by writing a reason now. Fix it, or keep it when its reason was on record before the build: "What counts as a reason" below says which records stand. Never change `DIRECTION.md` or `direction.json` during the review so that a row passes.
- `n/a`: the page had nothing to measure for this check. The detail column says why.

It exits 0 even when rows need a reason. Exit 3, 4 and 2 mean the same as for the capture script; on exit 3, go to "Reduced review". Unlike the capture script, it has no load fallback, so a page that never goes quiet on the network ends in exit 4 here even when its captures came out: turn the polling or the open request off for the review, for example with the sample-data mode or a query parameter, or measure a production build, then run it again. If that cannot be done, write it under `Not verified`.

### 2. Pattern scan

```
node <skill dir>/scripts/slop-scan.mjs <source dir> --accepted <ids>
```

- `<source dir>` is the folder that holds the code built for these screens, for example `src/`. Name several when the code is spread out. Quote each one. The scan skips `node_modules`, build output and any `.showpiece/` folder inside the folders you name, so naming the project root does not mix in the concepts the user did not choose.
- `--accepted` takes the `acceptedPatterns` list from `direction.json`, joined with commas, for example `--accepted numbered-eyebrow,italic-serif-accent`. Leave it out when the list is empty. These patterns came with the chosen concept and the user accepted them: the scan skips them, and the review never undoes them.
- **Exit 0** means nothing was found. **Exit 1** prints one line per finding, `file:line [id] excerpt`, then one line per id saying why it reads as a default. **Exit 2** means the command was wrong or a path does not exist.

Each finding is a common pattern the build brought in that the chosen concept did not have. Remove it, or keep it when the user asked for it, and write down the user's words. A scan that finds nothing says only that these patterns are absent. It does not say the screens are good: an empty or unfinished page scans clean too. [slop-catalog.json](../library/slop-catalog.json) lists every id with what it matches and why.

### 3. Pass check

A reviewer who did not build the screens gives an unscored first impression before answering the 12 questions in [pass-check.md](../library/pass-check.md) from the captures. Fill in [reviewer-prompt.md](../references/reviewer-prompt.md) and hand it over. Keep this first reading in the critique even when the technical review is clean. In a separate editorial pass, compare it with the [designer or jury commentary](../references/art-direction.md) available from scouting. Do not prime the fresh reviewer with a favorite or a trend.

- When you can start a separate agent with a fresh context, give it the prompt with only the captures, `BRIEF.md`, `DIRECTION.md` and the chosen concept. Never give it the conversation, the code or your notes on how the screens were built.
- When you cannot, run a separate pass yourself: put the build aside, read only the captures and those three documents, and answer as the prompt asks.

Each answer is Yes, No or N/A with a reason, and names the capture it rests on. Fix every No. When a No cannot be fixed within this job, because it needs an asset or the user decided it, write down the reason.

The same reviewer then answers the ten questions in [critique-rubric.md](../library/critique-rubric.md), as Part 3 of the prompt. They are about craft the measurements cannot see: finish, consistency, pictures, brand fit, text over pictures. Each answer is `pass`, `minor`, `major`, `accepted` or `N/A`, with the capture it rests on.

- Fix every `major`. Fix each `minor`, or carry it into `REVIEW.md` as open.
- `accepted` means the reviewer found a cost the user took with the concept. Check that `DIRECTION.md` records it, then leave it as it is.
- The findings are a list. Do not turn them into a score, and do not report a low count as quality.

### 4. Fidelity to the chosen concept

Open `chosen/index.html` next to the captures at the same width, and the still concept of each other screen in `chosen/`. Check four things:

- **Signature move:** it is there and works as in the concept.
- **Type:** the same typefaces, scale, weights and line heights. The heading ratio the measurements report is close to the one `DIRECTION.md` gives after `Measured heading ratio:`. A heading that grew or shrank by more than about a tenth has drifted, even when it is above the floor in `direction.json`.
- **Color:** the same roles, with the accent in the same places.
- **Layout:** the same big layout in the first view, and the layout principles of `DIRECTION.md` on every screen.

Part 2 of the reviewer's answer gives a first reading; confirm it yourself. The chosen concept decides how things look, so where the build drifted from it, bring it back. A change the user asked for after choosing is not drift: write it down with the user's words.

## What counts as a reason

A finding may stay only for a reason that was on record when the decision was made. [design-judgment.md](../library/design-judgment.md) lists the records: the brief, the chosen concept's `concept.json`, `DIRECTION.md` as it was written when the direction was locked, and `chosen/index.html` showing the same value. A reason first thought of in review is not one.

| What the review sees | How it is treated |
|---|---|
| The sign-up button is quiet, and `Accepted cost:` in `DIRECTION.md` says so. | Kept. Quote the line. |
| The sign-up button has slipped below the first view, and the chosen concept had it in view. | Defect. Fix it. |
| The heading ratio is 3.2, and `DIRECTION.md` records 3.2 as measured on the chosen concept. | Kept. Quote the line. |
| The heading ratio is 3.2, the chosen concept measured 4.4, and no record explains it. | Drift. Bring it back. |
| Body text fails contrast after the build. | Defect. Fix it. No record makes unreadable text acceptable. |

When a finding has no record and you still think it should stay, do not write the reason yourself. Put it to the user as an open point, and record the answer in the user's words.

## Fix and check again

- Every `needs-reason`, every scan finding, every No, every critique finding and every drift ends one of three ways: fixed, kept with the record that allows it, or left open for the user to decide.
- After fixing, run "Capture" and the four checks again, with the next round number in the folder names so that each round's captures stay apart.
- Run at most 3 rounds. Whatever is still open after the third round goes into `REVIEW.md` and into your report to the user. Never hide it.

## Reduced review

Use this when a script ends with exit code 3, because Playwright or its browser is missing, and the user declined the install or it cannot be done here. Without a browser:

- Skip the capture, the measurements, the reviewer's pass check and critique from captures, and the side-by-side comparison with the chosen concept.
- Run the pattern scan as usual.
- Do a self-check: go through the questions in [pass-check.md](../library/pass-check.md) against the code, `DIRECTION.md` and the chosen concept, and answer only what the code shows plainly. Mark each answer "from the code, not seen".
- Write "Browser review was not done." at the top of `Summary` in `REVIEW.md` and at the start of your report, and list every check that did not run under `Not verified`.
- Do not say it passed, and do not call any part of it a pass. A reduced review can find problems; it cannot clear the screens.

## Review only

Use this path when the user asks you to evaluate screens that already exist and nothing is to be built.

- There is no gate. Create a job folder `.showpiece/<job>/`. If it is the project's first job, add `.showpiece/*/refs/` and `.showpiece/*/captures/` to the project's `.gitignore`.
- When the job has no `BRIEF.md`, copy the [BRIEF template](../templates/BRIEF.md) into it and write a short one from what you read on the screens: what the product does, the screens with the primary one first, and the states you can see. Start each such line with "Read from the screen:". Leave the sections you cannot read, then start.
- Without a `DIRECTION.md`, run the measurements without `--direction` so that the defaults apply, run the scan without `--accepted`, and answer the pass check by its defaults. Nothing is on record for such screens, so a `needs-reason` or a critique finding is reported as a finding for the user to weigh, not as a failure: the defaults are a reference there, and the screen may have left one on purpose. Without a chosen concept, skip the fourth check and say so under `Fidelity to chosen concept`. When an earlier job's `DIRECTION.md` and `direction.json` cover these screens, use them.
- Run "Capture" and the four checks as above, then write `REVIEW.md`. Report what you found. Change the code only when the user asks for fixes, and then check again in rounds as above.

## Write REVIEW.md

When the job folder has no `REVIEW.md` yet, copy the [REVIEW template](../templates/REVIEW.md) into it. Fill every section and delete its `_TODO_` line:

| Section | What to write |
|---|---|
| Summary | In a few lines: how to open the result, the signature move, the pass check count, and what is still open. After a reduced review, start with "Browser review was not done." |
| Behavior replay | Report the selected revision, both viewports, unmatched or unverified steps and the current report path. If there is no recorded baseline, say so. |
| Measurements | The last round's result for each screen: every check that is not `pass`, with its value, its threshold and its reason. Name the report files. |
| Pattern scan | The command with its `--accepted` list, then each finding with its file and line, and whether it was removed or why it stays. |
| Pass check | Each question with its answer and evidence, the extra question under 9, and the count, for example "9 Yes of 10 answered, 2 N/A". |
| Critique | Lead with the reviewer’s first impression and the observation most likely to change the work. Then include each question that is not `pass`, with its answer, its evidence and what was done: fixed, open, or accepted with the line of `DIRECTION.md` that records it. No score. |
| Fidelity to chosen concept | Signature move, type, color and layout: kept or drifted, and what was done about each drift. The heading ratio measured on the build next to the one recorded for the chosen concept. |
| Licenses | Build recorded these. Check each line against what the code loads now (`package.json`, font links, icon imports), add anything missing, and flag a license whose conditions the project does not meet yet. |
| Not verified | Every check that did not run, and why. Each pass check answer that was N/A because the captures could not show it. What only a real device shows, such as the iOS address bar and low power mode. |
| Rounds | One line per round: what it found and what was fixed. |

## Hand off

This is the last stage. Tell the user in a few lines:

1. How to view the result: the address or command, and which screen to open first.
2. The signature move, and how to try it.
3. The pass check result: the count, and each question still answered No. Then the critique findings that are still open.
4. What is left: measurements still needing a reason, scan findings that stay, drift from the chosen concept, points that wait for the user's decision, and anything open after the last round.
5. What only a real device can confirm, such as the iOS address bar and low power mode.

After a reduced review, say first that browser review was not done, and name the checks that did not run. Point the user to `REVIEW.md` for the details.

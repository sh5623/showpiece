# Stage 3: concepts

Draw two or three concepts that really differ, show them side by side, and let the user pick one in their own words. The pick becomes `DIRECTION.md`, `direction.json` and a copy in `chosen/`, and the build and review stages hold the code to them.

## Gate

Run the concepts gate on the job folder:

```
node <skill dir>/scripts/gate.mjs concepts <job dir>
```

`<skill dir>` is the folder that holds `SKILL.md`, one level above this file. Quote `<job dir>`. It must print `OK concepts`. On exit 1, tell the user what is missing and go back to the stage it names, as "Gates" in [SKILL.md](../SKILL.md) describes.

Then read `BRIEF.md` and `REFERENCES.md` in the job folder. On the Extend path, read the earlier `DIRECTION.md` and `direction.json` too, and follow "Extend path" below instead of drawing several concepts.

## What a concept is

- **Three concepts, at least two.** Each has a short name and a one-line idea.
- **A page, not a description.** Each concept is a single HTML file that opens in a browser with nothing to install, whatever the final stack is. Keep the CSS and scripts inside the file. You may load one motion library from a CDN, no more. Concepts are quick to make and meant to be thrown away.
- **Real content.** Fill each concept with the real content from `Functions and content` in `BRIEF.md`. No placeholder text.
- **Scope.** The first view of the primary screen, one core section, and the states listed under `Required states` in `BRIEF.md`. The user should see the main screen and its states before choosing.
- **The signature move works.** In its minimal form, one interaction or one scroll section really runs. The rest may be still. For heavy types such as 3D or an image sequence, show a simplified approximation, say on the page that it is one, and list what the final version needs under `implementationRisk` in its `concept.json`.
- **Each concept states** its starting references and borrowed principles, what it invents, one signature move and its type, a font pairing, three color roles and a motion level. Normally take one idea each from at least two distinct references per concept, without reusing them across concepts.
- With a documented `Limited access` shortage, distribute the available cards once across the concepts. Give each at least one if there are enough. Remove unused cards. With `No references`, use none. Wherever there is no source, write `references: []` and explain in `borrowed` that the idea comes from a specific fact in the brief. Never invent a citation.

## Design the decision

First, complete one sentence for yourself: “I am about to ___ this ___ for/to ___, with this consequence ___.” Keep the necessary facts visible beside the action in **every** proposed direction at desktop and phone sizes. A name or value inside a confirmation dialog arrives too late to inform the first click.

When the choice changes a material term, put the **difference beside each option before selection**. Compare the consequences side by side rather than making people toggle back and forth to remember a number. Make an unavailable combination distinguishable from an unselected one. Name consequential actions on the control itself. Keep the active summary, controls and visual in sync, including after undo.

For each concept, start with a different way to reach that decision. What can a person tell from the arrangement, size, or position of the content before reading individual labels? When references are scarce, use the relationships under `Looking for`. If the difference disappears when you take away the color and the decorative image, change the way the content works.

For a task with repeated choices, design the working area first. Cover the global header and any artwork. Can a first-time visitor tell what the choices apply to, including the current date or scope, from that area alone? If a fact is missing, put it in the group heading or beside the options. Show a unit price with the offer. Reserve the total in the confirmation area for an actual selection, and distinguish empty, selected and committed states.

Make the signature move earn its space. In an operational screen, spend the largest visual area on the difference someone must spot or the result of their action. A picture of the industry or a repeated logo cannot do that job. A visual that looks like a control should work as one. If a diagram repeats choices, show the same available, unavailable and selected states in both places, or simplify it to an unmistakable readout.

For a product launch, distinguish what is being offered from what it depicts. Show the product itself in use in at least one direction when the brief allows. Let a sample demonstrate the real format or interaction and a specific, verifiable detail. In every direction, make the offer clear before asking for commitment. Keep the decision terms and action together. If art breaks the frame, let it cross empty space without obscuring letters or controls.

For physical products, show scale or context without hiding the construction detail that helps someone choose. If the options share a hero asset, change the viewpoint or the action it supports. Test whether the two scenes still have different reasons to exist with branding hidden. Label close-ups by the part they reveal. Check that annotations still point at the right feature when the image resizes.

Sketch the narrow layout independently. Preserve the meaning of the graphic, not every detail. Reframe the important subject, move key labels into readable HTML when a diagram shrinks, and keep the consequence of an action near its control.

When choices depend on each other, show the relationship **before** the user runs into a conflict. For example, a shared time scale can reveal overlap. If proportional blocks squeeze short entries on a phone, separate the scale from the readable list, or mark the conflicting entries directly. Keep the same information in both layouts. Verify the shortest entry, the longest label and the last choice together, without shrinking the text to make them fit.

## Six axes

Before settling on the axes, [challenge each direction with a real task](../references/compare-states.md). Identify the strongest example you inspected and one advantage your own content can demonstrate. A reference that depends on unavailable imagery needs a different visual idea.

Two concepts count as different only when they differ on most of these six axes. Describe each concept's value on each axis in a few words in its `concept.json`.

| Axis | What it is | Values |
|---|---|---|
| `layout` | The big layout of the first view | Free words, for example "split screen", "single column", "full-bleed canvas". |
| `typeVoice` | The voice of the type | Free words, for example "bookish serif", "technical mono", "quiet grotesk". |
| `colorAnchor` | Where the palette starts from | Free words, for example "paper and ink", "one deep green", "dark canvas". |
| `wowType` | The type of signature move | One of the six ids in "Signature move types" below. |
| `density` | How much sits on one screen | Free words, for example "airy", "medium", "dense". |
| `motionLevel` | How much moves | `M0` none, `M1` state changes only, `M2` one staged moment, `M3` scroll narrative. |

**Distance rule.** Any two concepts must differ on at least 4 of the 6 axes. When the brand typeface or colors are fixed (`fixedAxes` in `direction.json`, written on the Existing design path), compare only the axes that are not fixed: any two concepts must differ on at least 2 of them. When a pair falls short, redraw one of the two. Changing the words in `concept.json` without changing the page does not count.

Pick the motion level from `Users and frequency` in `BRIEF.md`: a tool used every day gets `M0` or `M1`, a page seen once can take `M2` or `M3`.

## Signature move types

| `wowType` | What it is | Code alone? |
|---|---|---|
| `product-demo` | The screen works like the product itself | Yes |
| `scroll-narrative` | A pinned section where scenes unfold as the user scrolls | Yes, but the scene material is an asset |
| `object-3d` | A character or a 3D object | Procedural shapes only |
| `type-led` | The letters themselves are the picture | Yes, with free fonts |
| `material` | Material and atmosphere: photo, video, blur | Blur and gradients only |
| `frame-break` | The page breaks its own frame | Yes |

- One signature move per screen, and only the primary screen needs one.
- It comes from the product verb in `BRIEF.md`. If the same move would make sense on another product unchanged, it is not a signature move.
- A screen used every day gets a quiet move: `type-led`, or a small `product-demo`. Keep `scroll-narrative` for pages seen once.
- If `Assets` in `BRIEF.md` lacks what a type needs (photos, video, 3D), pick a type that code alone can do, or show an approximation that says so.

## Choose type from the atlas

When limited to system fonts, skip the atlas workflow below. Establish contrast through local families, width, weight and numeral treatment that work for the actual script. Check the narrowest real labels in the rendered fallback. Record only the fonts actually used.

The [type atlas](../library/type-atlas.json) lists free fonts by mood. Each entry gives the font's role (`display`, `body` or `label`), its scripts, a scene where it works, when to avoid it, the body fonts that pair with it, a Hangul partner, its license and one line on how to load it. The mood ids and their near moods are in [moods.json](../library/moods.json), the same words the [color guide](../library/color.md) starts from.

1. Match each of the `Mood words` in `BRIEF.md` to the closest mood id in [moods.json](../library/moods.json), by its label.
2. Run the type picker for that mood and the role you need:

   ```
   node <skill dir>/scripts/pick-type.mjs --mood <id> --role display
   ```

   Add `--script latin` or `--script hangul` to keep only fonts with those letters, and `--json` for the full entries. Fonts come best first, and fonts marked overused, which are common in generated pages, come last. When no font carries the mood, the picker widens once through the mood's near moods and says so; with `--json` it says so on stderr, so the output stays a JSON list. Exit 1 means no font fits even then; exit 2 means the command was wrong.
3. Give each concept a different pairing: its own display font, a body font from that entry's `pairsWith`, and a `label` font only when the concept needs a third face. Pick an overused font only with a reason, and write the reason next to it in `fonts`. Load each font the way its `load` line says; a font stylesheet link is fine in a concept page.
4. When `Languages` in `BRIEF.md` includes Korean, every concept needs a Hangul display font as well. Run the picker again with `--script hangul`, or take the `hangulCounterpart` of the Latin display font, and pick a body font that has Hangul.
5. When a reference uses a paid font, never use the paid font. Pick the closest free font from the atlas and write it in `fonts` in `concept.json` with the corrections that bring it closer, for example `"display": "Anton, letter-spacing 0.02em, weight 400 (closest free font to the reference's paid face)"`.
6. When nothing in the atlas fits, you may use a free font from outside it. Open its license at the official source first, the font's own repository or its Google Fonts entry, and use it only under OFL-1.1, Apache-2.0, MIT or Ubuntu-1.0. When that concept is chosen, write the font, its license and the source you checked under `Type` in `DIRECTION.md`.

## Draw the concepts

Read [live mixing](../references/live-mix.md) before drawing. Put the shared roles in every new concept, keeping signature lettering and functional colors separate. For interactive jobs, write [the behavior plan](../references/behavior.md) from the brief's required states in the job folder before drawing. Give each concept the same stable targets. The board shows the scenario names. Its live indicator describes style application only.

1. Give each concept a short id such as `a`, `b` and `c`, and draw it as `concepts/<id>/index.html` in the job folder. Design from the brief and the references. The pattern scan comes after the concepts exist, not while you draw.
2. Copy the [concept.json template](../templates/concept.json) to `concepts/<id>/concept.json` and fill it:

   | Field | What to write |
   |---|---|
   | `id` | The folder name. |
   | `name`, `oneLiner` | The short name and the one-line idea. |
   | `axes` | The six axis values. |
   | `wow` | The signature move in one or two sentences: what the user does and what happens. What it takes to build goes under `implementationRisk`, not here. |
   | `references` | The starting references, each named exactly as on its `REFERENCES.md` card. When `REFERENCES.md` fills `No references` instead, the check skips this rule. |
   | `borrowed` | The principle taken from each starting reference, in a sentence or two. Write it as `<reference> — <principle>` for each reference in turn, for example "r1 — the dated left rail. r2 — tight table rows.", and the board shows each principle under its reference. Fill it for every concept. |
   | `invented` | What this concept invents that none of its references has. Fill it for every concept. |
   | `tradeoff` | `gain`: what this concept gets right that the others do not, in one sentence. `cost`: what it gives up for that, in one sentence the user can check on the page, for example "the waitlist button is quiet in the first view". The cost of the concept the user picks becomes part of the direction. Fill both for every concept. |
   | `implementationRisk` | Not in the template: add it. `assets`: every photo, video, 3D model, illustration or paid font the final version needs and the user does not have. `approximations`: every part this concept only approximates. Write `[]` for a list with nothing in it. On the board an empty list reads "None" and a missing one reads "Not filled", each list by itself. |
   | `fonts` | `display` and `body`, and `label` when a third face is used. |
   | `colors` | `base`, `support` and `accent`, as OKLCH values. |
   | `commonPatterns` | Not yet. The pattern scan below adds it. |

   A `concept.json` written before `implementationRisk` existed may keep its asset note in `wow`. It still reads as it is; do not rewrite it.

3. Run the concepts check:

   ```
   node <skill dir>/scripts/concepts-check.mjs <job dir>
   ```

   - **Exit 0** prints the path of the draft board, `concepts/index.html`. Keep this draft private until the final check below.
   - **Exit 1** prints one line per problem, for example `a and b differ on 3 of 6 axes, need 4 (same: typeVoice, colorAnchor, motionLevel)`, and writes no board. Redraw the concepts, then run the check again.
   - **Exit 2** means the command was wrong.

   The check reads `fixedAxes` from `direction.json` when the job folder has one. To give them on the command line instead, add `--fixed typeVoice,colorAnchor`.

## Inspect the first view

Before judging the concepts, inspect each at its actual desktop and phone sizes. Use the requested viewports or the board defaults (1440×900 and 390×844). A scaled board thumbnail can hide clipped details and unreadable labels.

For your own local concepts, use this command when Playwright is available:

```
node "<skill dir>/scripts/preview.mjs" "<job dir>"
```

Append `--offline` when access is limited or the file must work without a connection. This runs Chromium offline and reports attempted HTTP(S) requests by resource type. For a standalone offline file, remove the dependencies and try the interactions offline too.

For critical facts supplied as short literal text, add `--expect "value"` for each fact someone should see before acting, such as a recipient or the different prices of two options. A `check-first-view` finding means the tool could not locate it in one visible text node. Inspect split labels, illustrations and intentional scrolling by eye. Do not add hidden text, force every detail above the fold or substitute a string match for a usability check.

Open the first-view captures in `captures/concepts/<id>/`. The JSON lists script errors, possible SVG cropping and labels rendered below 12 CSS pixels after scaling. Treat these as inspection cues. Preserve intentional bleeds, but repair clipped subjects and illegible information. Exit 0 means captures were made. On exit 3 (no browser) or 4 (render problem), inspect another way if possible and name any gaps. Check interaction separately.

Before saying a form or control is in the opening view, use `--expect-id join` for an actual element such as `<form id="join">`. Repeat for other required IDs. A header link with identical wording does not establish that the form is visible. Inspect the captures for partial occlusion and qualify the comparison by width.

1. Without scrolling or interacting, find the action and the facts needed to choose. Check the initial state, then try a change and its reversal. If the graphic contradicts the control or a key decision depends on guessing, revise the concept before comparing it. If the same illustration fits a neighboring service unchanged, replace it with evidence of this specific offering or give that space back to the task.
2. On the phone, check the subject's edges, legibility of text inside graphics, and whether a visitor can see what just changed. Leave room for deliberate scrolling when the page calls for it.
3. Review the weaker direction on its own. Can someone point to the evidence for their choice, tell what the action changes and recover if they change their mind? Repair the biggest omission before comparing. Keep a genuine trade-off. Missing information required by the brief is a defect.
4. If you cannot render the page, disclose that gap. Base the comparison only on what you could check.

## Compare changed states

For an interactive job with a trusted, self-contained fixture and a browser, run the [private comparison](../references/compare-states.md) before recommending anything. It places the same scenario checkpoints next to each other.

```
node "<skill dir>/scripts/proof.mjs" "<job dir>"
```

Inspect the changed result, the blocked choice and the way back in every candidate. Resolve disagreements and repeat after fixes. Explain any unverified states. Record evidence in the existing comparison reasons. The comparison never replaces user approval or post-build replay.

## Scan for common patterns

Before the user sees the board, run the pattern scan once on each concept folder. Scan `concepts/<id>/`, never `concepts/` itself, which also holds the generated board:

```
node <skill dir>/scripts/slop-scan.mjs "<job dir>/concepts/<id>/" --json
```

- **Exit 0** prints `[]`: the scan found no common pattern.
- **Exit 1** prints the findings as a JSON list, one entry per pattern with its `id`, `file` and `line`. This is the scan's result, not a failed run.
- **Exit 2** means the command was wrong or the folder does not exist.

Write the distinct ids into each `commonPatterns`, or `[]` when the scan found none. Keep the patterns visible so the user can decide. If the scan cannot run, omit `commonPatterns`, disclose the missing check and show only a clearly labeled draft. Never substitute `[]` for a missing scan.

## Compare the concepts

Take [a first look without the scorecard](../references/art-direction.md) before reading the comparison labels. Give room to a surprising preference, even if a different design has fewer defects. For a creative brief, try the strongest objection as an actual edit. Keep the version that serves the audience better. Explain the difference in the existing recommendation, in your own words.

Do this after the scan and before the user sees anything. The distance rule made the concepts differ. The comparison says which one suits this brief, and why.

1. Read [design-judgment.md](../library/design-judgment.md). Then read the index of the [design cases](../library/design-cases/index.md) and open at most two cases whose conflict is the one between your concepts. Not before this point: a case read before drawing becomes a look to follow.
2. Copy the [comparison template](../templates/comparison.json) to `concepts/comparison.json` and fill it:

   | Field | What to write |
   |---|---|
   | `criteria.purpose` | Which concept best serves `Screen purpose` in `BRIEF.md`. |
   | `criteria.hierarchy` | Which concept makes the next action and the information needed to take it clearest. Cite a visible difference on the phone as well as the desktop when both were checked. |
   | `criteria.brand` | Which concept could least be mistaken for another product's page. |
   | `criteria.buildRisk` | Which concept carries the least risk in the build, read from each `implementationRisk`. |
   | `lead` | In each of the four: the id of the concept that leads, a list of ids such as `["a", "c"]` when they are level, or `null` when concepts cannot answer the question. |
   | `why` | In each of the four: the reason, as something the user can check on the board. For `null`, why it cannot be judged. |
   | `recommendation.concept`, `because` | The concept you recommend and the reason, tied to what `Screen purpose` puts first. |
   | `recommendation.switchTo` | At least one entry: another concept, and `when` it becomes the better pick, for example "the size of the waitlist matters more than the first impression". |

3. Keep to these rules:
   - Level and undecided are answers. Do not force a lead.
   - Never count the leads. The recommendation follows what the brief puts first, not the number of questions a concept leads.
   - Always say what would change the recommendation.
   - Build risk alone never rules a concept out. Name the risk and let the user weigh it.
4. Finish with the following command. It requires the comparison and verifies the trade-offs, risk lists, reference names and current scan results. The board is not ready to show without it.

   ```
   node "<skill dir>/scripts/concepts-check.mjs" "<job dir>" --ready
   ```

   On exit 1 fix the reported gaps and rerun. A previous board on disk may be stale. Exit 0 writes one portable `concepts/index.html` with the concept HTML embedded. Keep assets inline and each page within the 512 KiB pattern scan limit. Linked fonts and CDN libraries still need network access. Each preview runs in a sandboxed frame with scripts enabled, so test the key interaction inside the board. Do not rely on storage, external forms or access to the parent page.

## Show the board

- Open the generated file for the user if possible, or link the file directly. It includes the job title, visible notes, reference names and the contents of each concept page. Check for sensitive content before sharing. Keep it local unless the user requests distribution.
- Explain how to try each concept, what it gives up and any common patterns. The board starts with the trade-offs. **Show details** reveals the signature moves, colors, type, six axes, references, risks and scan findings. **Mobile** switches all previews to 390 px. **Enlarge** expands the same running preview.
- Recommend one concept and say when you would change your mind. Explain how to try a state, use **Pick** to change typography or colors in place and compare with **Original**. If the board labels a selection request-only, explain that a redraw is required. Wait for the user's own reply. A click or a copied draft alone never counts as a decision.
- If the user asked only for a board, stop here. A request to revise or mix concepts stays in this stage until the user confirms and asks to build.

## The user picks

- The user picks in their own words. Keep their exact words: they go into `DIRECTION.md`.
- For a mix such as "B with A's type", keep B's layout and signature move. By default, take A's display and body fonts for headings and body text. If B's signature uses lettering as the picture, keep its original typeface there. Follow the user's explicit changes over these defaults.
- If the reply includes a live recipe, use [mix.mjs](../references/live-mix.md) to materialize the exact preview. Show it and get confirmation. Preserve the generated `chosen/index.html`. Recheck the fonts, cost, risks and pattern findings against the actual combination.
- If no recipe is available or the request goes beyond the supported roles, redraw the mix once into `chosen/` as `chosen/index.html` with a `chosen/concept.json` that describes the mix, with a `tradeoff` and an `implementationRisk` of its own. A mix can carry common patterns that neither concept's scan showed, so scan it the same way:

  ```
  node <skill dir>/scripts/slop-scan.mjs "<job dir>/chosen/" --json
  ```

  Write the ids it finds into `commonPatterns` in `chosen/concept.json`, or `[]` when it finds none. Show the mix with those patterns named, and ask the user to confirm it before you lock the direction.
- When `Screens` in `BRIEF.md` lists more than one screen, draw every other screen as a still concept in the chosen direction, one HTML file per screen in `chosen/` (for example `chosen/settings.html`). Show them all at once and get the user's confirmation before build, so that no screen appears for the first time in the code.
- Never start building before the user has picked.

## Extend path

Use this when the job follows a direction that already exists: the Extend path, or Existing design when the user chose to keep the existing direction.

1. Draw one concept of the new screens in the existing direction, with its typefaces, colors, spacing, motion budget and layout principles. Use the same layout: `concepts/<id>/index.html` and `concepts/<id>/concept.json`. In `wow`, write how the existing signature move shows up on these screens, or why these screens stay quiet. `tradeoff` and `implementationRisk` are welcome and not required, and there is no comparison: one concept has nothing to be compared with.
2. Check it:

   ```
   node "<skill dir>/scripts/concepts-check.mjs" "<job dir>" --extend --ready
   ```

   With `--extend` the check expects exactly one concept. It skips the distance, comparison, scan record and reference counts. The brief and reference gate still runs. `wow` and `index.html` are required.
3. Show it and ask the user to confirm it in their own words, or to say what to change.
4. Lock the direction as below, but keep the existing direction instead of starting from the templates. When this job folder has no `DIRECTION.md` yet, copy the earlier job's `DIRECTION.md` and `direction.json` into it. Do not fill their sections again: add the user's words about the new concept to `User's choice`, and the path of the new copy, `chosen/index.html`, to `Chosen concept`.

## Lock the direction

Once the user has picked:

1. If the user picked a single design without a recipe, copy its folder to `chosen/` so it holds `chosen/index.html` and `chosen/concept.json`. Preserve an existing confirmed mix. When the job has `behavior.json`, [record the baseline](../references/behavior.md) against this approved copy before writing implementation code.
2. Measure the heading ratio of the chosen concept, from the project's root folder:

   ```
   node <skill dir>/scripts/measure.mjs --url "<file address of chosen/index.html>" --widths 1440
   ```

   The address is a `file://` one. `node -p "require('node:url').pathToFileURL(process.argv[1]).href" "<job dir>/chosen/index.html"` prints it with spaces and non-Latin letters encoded. Read the `value` in the `heading-ratio` row: that is the ratio the user chose. On exit 3, when no browser is there, work the ratio out from the concept's CSS and say that it was not measured in a browser. On the Extend path, skip this step and the two after it: the copied `DIRECTION.md` and `direction.json` stay, with only the additions step 4 of "Extend path" names.
3. Copy the [DIRECTION template](../templates/DIRECTION.md) to `DIRECTION.md` and fill every section.

   | Section | What to write |
   |---|---|
   | User's choice | The user's words, verbatim, each line starting with `> `. |
   | Chosen concept | The concept id and name, its one-line idea, and the path of the copy, `chosen/index.html`. Then a line that starts `Accepted cost:` and gives `tradeoff.cost` of the chosen concept as the user saw it on the board. The review keeps what this line names and does not call it a defect. |
   | Signature move | One sentence. |
   | Type | The font pairing with sizes, weights and line heights, and how each font is loaded: install method and license. Then a line that starts `Measured heading ratio:` with the number from step 2. |
   | Color roles | Base, support and accent, each with its OKLCH value and where it is used. |
   | Scale and spacing | The type scale and the spacing steps. |
   | Motion budget | The motion level, what moves and for how long (reactions within 400 ms), and what remains under `prefers-reduced-motion`. |
   | Layout principles | The layout rules every screen keeps. |
   | Accepted patterns | The common patterns in `chosen/concept.json` that the user accepted, each with the reason. Write "None" when there are none. |
   | Not doing | What this direction leaves out on purpose, including the common patterns the user did not accept. |

4. Copy the [direction.json template](../templates/direction.json) to `direction.json` and fill it:

   | Field | What to write |
   |---|---|
   | `accentColors` | The accent color values, starting with `colors.accent` of the chosen concept. |
   | `acceptedPatterns` | The ids from `commonPatterns` in `chosen/concept.json` that the user accepted. For a mix they come from the scan of `chosen/`, not from the concepts it mixes. |
   | `fixedAxes` | `typeVoice` when the brand typeface is fixed, `colorAnchor` when the brand colors are fixed, `[]` when neither is. |
   | `primaryScreen` | The primary screen named under `Screens` in `BRIEF.md`. |
   | `headingRatioMin` | The floor the build is measured against, not the measured ratio itself: the ratio from step 2 less 0.25, rounded down to a half, and never above 4. A concept measured at 3.96 gets 3.5, and one at 5.2 keeps 4. The floor leaves room for small differences between the concept and the build. A heading that grew or shrank is caught in review, where the build is held against the chosen concept. |
   | `headingLineHeightMax`, `motionMaxMs`, `accentAreaWarn`, `widths` | Keep the defaults unless the direction needs other numbers, and give the reason in `DIRECTION.md`. |

5. When the chosen concept and `DIRECTION.md` disagree later, the concept decides how things look and `BRIEF.md` decides what the screen shows.

## Hand off

1. Run the build gate on the job folder:

   ```
   node <skill dir>/scripts/gate.mjs build <job dir>
   ```

   It must print `OK build`. Each `MISSING` line names a file or section to finish. Never fill one with filler just to pass.
2. Tell the user in a few lines the chosen direction, its signature move, the cost they accepted with it and the patterns they accepted.
3. Go to the next stage: read [build.md](build.md) in this folder.

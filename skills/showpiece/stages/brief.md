# Stage 1: brief

Turn the request into a filled `BRIEF.md` in the job folder while asking the user as little as possible. Find the facts yourself. Only decisions go to the user.

## Before you ask

1. Pick a short job name and create `.showpiece/<job>/` in the user's project. Copy the [BRIEF template](../templates/BRIEF.md) into it as `BRIEF.md`. If this is the project's first job, add `.showpiece/*/refs/` and `.showpiece/*/captures/` to its `.gitignore`.
2. Gather what the user has already said: the request, earlier messages, and any spec or ticket they pointed to. Never ask again for something already said.
3. Find the facts yourself instead of asking for them:
   - **Stack.** Read `package.json` and the config files. Note the framework, the styling approach (plain CSS, CSS modules, Tailwind, CSS-in-JS), the libraries already in use, and the widths and browsers the project targets.
   - **Existing tokens.** Read the theme, the CSS custom properties and the Tailwind config for the fonts, colors, spacing and motion values already in use.
   - **Existing screens.** If the project already has screens, run it and capture them at 1440, 768 and 390 px wide into `captures/brief/` in the job folder, which the `.gitignore` lines from step 1 keep out of git. From the project's root folder, run `node <skill dir>/scripts/capture.mjs --url <local url> --out "<job dir>/captures/brief/<screen>"` once per screen. Look at the captures before you write a single question.
4. Check the path chosen in [SKILL.md](../SKILL.md). On Existing design, do the "Existing design" section below before your first question round. On Extend, read the "Extend path" section first.
5. Fill every section of `BRIEF.md` you can from what you found. Only the gaps become questions.

Under `Screen purpose`, identify what someone must know before acting. Which alternative changes the outcome, by how much, and who or what is affected? Carry those facts through to the first view of each concept. Under `Required states`, record what changes and how someone can correct their choice. Use what the request already gives you.

## Ask only decisions

- Ask in the user's language. Keep the `BRIEF.md` headings in English, because the gate finds sections by heading. The text under them may be in the user's language.
- Ask only for decisions, the things the request and the project cannot tell you. Never ask for a fact you can find by reading or running the project.
- Give every question your recommended answer and a one-line reason, so the user can accept it with a short "yes".
- Ask at most 5 questions per round. Put every question that can be answered now into the same round instead of asking one at a time.
- Ask at most 3 rounds. After the third round, or sooner when nothing important is left, stop asking. Write each open decision as your best guess in its section and mark it as an assumption.
- Always ask about assets unless the user already listed them. Photos, video, 3D, a logo or a paid typeface cannot be made with code alone, and they decide which signature moves are possible.

A question looks like this:

> 2. Which three words describe the feel you want?
>    Recommended: calm, precise, warm. Your copy is short and factual, and the logo uses a soft serif.

To mark an assumption, start its text with "Assumption:" in its section and list it again under `Assumptions` with a one-line reason.

## Fill BRIEF.md

Every section except `Assumptions` is required. The gate treats a section as empty while it still contains `_TODO_` or holds nothing but the template's comments, so delete `_TODO_` when you fill a section.

| Section | What to write | Used later by |
|---|---|---|
| Product verb | One sentence on what the product does, built on one verb ("book a court", "track a parcel"). | concepts: the raw material for the signature move. |
| Users and frequency | Who looks at the screen and how often: a tool used every day, or a page seen once. | concepts and build: the motion budget. Daily tools get less motion. |
| Screen purpose | The one action the user should take on this screen. When the request gives the screen more than one aim, such as building excitement and collecting sign-ups, say which one leads the first view and which one waits. Ask when the request does not settle it, or write your reading as an assumption. | concepts and build: the hierarchy and the primary button. concepts: what the recommendation follows. |
| Functions and content | What the screen must do, with its rules, and the real content it shows. Copied, not designed: see the rule below. | concepts content, build, review. |
| Screens | The primary screen first, then every other screen in scope. | concepts: what to draw. Only the primary screen needs a signature move. |
| Mood words | Up to three words for the feel. | concepts: font and color choices. |
| Dislikes | Looks the user wants to avoid, and examples they disliked. | concepts: what no concept may do. |
| Loved references | Sites or captures the user gives, with what they like in each. Write "None" when there are none. | scout: the first references to study. |
| Assets | What exists: photos, video, 3D, logo, brand fonts, brand colors, real data, real product screens. Write "None" for what is missing. | concepts: which signature moves are possible, and the fallback when an asset is missing. |
| Required states | Screens that must be drawn, and states such as empty, loading, error, long text and narrow width. | concepts scope, review. |
| Languages | The languages that appear on screen. | concepts and build: font pairs, for example a Korean face next to the Latin one. |
| Stack and constraints | Framework, styling approach, libraries already in use, supported widths, performance and accessibility needs. | build. |
| Failure conditions | What would make the result a failure, in the user's words where possible. | review. |
| Assumptions | Optional. Each guess you made, the section it fills, and why. | every later stage: the first things to revisit. |

**Functions and content is copied, not designed.** Copy the functions, rules and content from what the user said and from existing specs. Ask only for a rule you cannot draw the screen without. If most of the functions are missing, tell the user so, fill the gaps with your best guess, and mark each one as an assumption.

When the job has several screens, name one primary screen. A job has one direction, and only the primary screen needs a signature move.

## Fast path

Use this when the user tells you to go ahead without questions.

- Do "Before you ask" as usual, then fill every section yourself and ask no brief questions.
- Mark every value you guessed as an assumption.
- Tell the user in a few lines what you assumed, so they can correct it.
- Fast changes the brief only. The user still picks a concept in the concepts stage, and Existing design still asks whether to keep the existing direction.

## Extend path

Use this when the project already has a direction in `.showpiece/<earlier job>/DIRECTION.md` and the new screens follow it.

- Create a new job folder for the new screens. When you arrive here from Existing design, stay in the current job folder instead: its `DIRECTION.md` is the direction.
- Read the earlier `DIRECTION.md`, `direction.json` and `BRIEF.md`. Never ask again what they already decide.
- Keep the brief short. Fill what is new: Screen purpose, Functions and content, Screens, Required states and Failure conditions. For a section the earlier job already answers, write "Unchanged, see `.showpiece/<earlier job>/BRIEF.md`".
- Extend skips scout. Copy the [REFERENCES template](../templates/REFERENCES.md) into the job folder. Under `Looking for`, name the new screen's design problem and the existing decision that solves it. Under `No references`, explain where the direction comes from, for example "Extend uses `.showpiece/<earlier job>/DIRECTION.md`." The concepts gate checks both sections.

## Existing design

Use this when the project already has screens with a design of their own but no `DIRECTION.md`. Write down the design that exists, then let the user decide whether to keep it.

1. Use the captures from "Before you ask", and capture any existing screen you missed at 1440, 768 and 390 px wide into the same `captures/brief/` folder.
2. Read the real values, not impressions: font families, sizes, weights and line heights; each color and where it is used; the spacing scale and the grid; transitions and animations with their durations. Take them from the code (theme, CSS custom properties, config) and from the running page (computed styles).
3. Copy the [DIRECTION template](../templates/DIRECTION.md) and [direction.json](../templates/direction.json) into the job folder and fill them as a draft. Separate what is fixed from what is free. Fixed is what the brand sets: logo, brand typefaces, brand colors. Free is the layout, the signature move, density and motion. Say in each section which it is.
4. In `direction.json`, list the fixed axes in `fixedAxes`: `typeVoice` when the brand typeface is fixed, `colorAnchor` when the brand colors are fixed. Put the brand accent colors in `accentColors`.
5. In your first question round, ask whether to keep this direction or explore a new one. Recommend one and say why.
   - **Keep:** quote the user's answer in the `User's choice` section of `DIRECTION.md`, each quoted line starting with `> `. Finish the draft, then follow the Extend path.
   - **Explore:** leave `User's choice` as `_TODO_` and follow the New screen path. Keep `fixedAxes` for what stays fixed, and remove an axis the user frees as well. The concepts stage replaces the draft with the chosen direction.

## Hand off

1. Run the scout gate on the job folder to confirm the brief is complete:

   ```
   node <skill dir>/scripts/gate.mjs scout <job dir>
   ```

   `<skill dir>` is the folder that holds `SKILL.md`, one level above this file. It must print `OK scout`. Each `MISSING BRIEF.md#<section>` line is a section to fill: from what you found, from a question if you have a round left, or as a marked assumption.
2. Tell the user in a few lines what the brief says, and list the assumptions.
3. Go to the next stage:
   - **New screen** and **Fast:** read [scout.md](scout.md) in this folder.
   - **Extend**, and **Existing design** when the user chose to keep: read [concepts.md](concepts.md) in this folder.

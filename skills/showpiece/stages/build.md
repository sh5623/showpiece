# Stage 4: build

Build the screens in the user's project from the chosen direction. Build the signature move first, check it once in the browser, then build the rest, every required state included. The chosen concept decides how things look; `BRIEF.md` decides what the screens show and do.

## Gate

Run the build gate on the job folder:

```
node <skill dir>/scripts/gate.mjs build <job dir>
```

`<skill dir>` is the folder that holds `SKILL.md`, one level above this file. Quote `<job dir>`. It must print `OK build`. On exit 1, tell the user what is missing and go back to the stage it names, as "Gates" in [SKILL.md](../SKILL.md) describes.

Then read, in the job folder:

1. `DIRECTION.md`: the user's choice, the signature move, type, color roles, scale and spacing, motion budget, layout principles, accepted patterns and what the direction leaves out.
2. `direction.json`: the numbers the review will measure against.
3. `chosen/`: open `chosen/index.html` and read `chosen/concept.json`. When the job has more screens, `chosen/` also holds a still concept of each one.
4. `BRIEF.md`: above all `Functions and content`, `Screens`, `Required states`, `Assets` and `Stack and constraints`.

## Follow the project

- Build in the project's own stack, file layout and conventions: its framework, its styling approach, its component patterns and its existing tokens. The concept was a single HTML file: translate it into the project's way of working instead of pasting it in.
- Put the direction's values (colors as OKLCH, type scale, spacing steps, motion durations) into the project's tokens or theme, not scattered through components.
- Add a new dependency only when `DIRECTION.md` needs it. Before adding one, tell the user its name, why the direction needs it and its license. Install it with the project's package manager and the library's own install guide.
- Make the functions in `Functions and content` really work on screen. Where no real data exists, use sample data that looks like the real thing. Servers, databases and sign-in stay out of scope.

## Signature move first

1. Build the first view of the primary screen with its signature move before anything else. It carries the most risk, and everything around it should be built to support it. Choose how to build the move from the tables listed under "Pick the technique" below: its type in [wow-types.md](../library/wow-types.md), and the scroll technique table in [motion-ux.md](../library/motion-ux.md). When the screens of this job stay quiet, as the Extend path can decide, start with the first view of the primary screen.
2. As soon as the first view and the signature move run, check them once in the browser. Start the project's dev server, check that the project's `.gitignore` has `.showpiece/*/captures/` (add it if not), and capture the page from the project's root folder:

   ```
   node <skill dir>/scripts/capture.mjs --url <local url> --out "<job dir>/captures/build-check"
   ```

   - **Exit 0** prints the path of `manifest.json`. Look at the screenshots next to `chosen/index.html`: does the signature move work at 1440 and at 390 px, do the type and colors match the concept, does anything spill sideways at 390 px?
   - **Exit 3** means Playwright or its browser is missing, and the script prints how to install them. Offer the user that step, and never install anything without asking. Until then, check the page in another way you have, and note that the mid-build check was not done in a browser.
   - **Exit 4** means the page could not open. Check that the dev server is running and the address is right. A page that keeps polling, or holds a request open, usually does not end this way: when the network has not gone quiet within 30 seconds, the script opens the page once more, waits for its load event and 6 more seconds, captures it and says so in one line on stderr. It still ends in exit 4 when even the load event never comes. Check that those shots show the page, not a loading screen.
   - **Exit 2** means the command was wrong.

   This is one check, not the review. Fix what it shows, then build the rest.

## Pick the technique

Choose techniques and libraries from the tables in `library/`, and stay inside the direction's motion budget:

- [wow-types.md](../library/wow-types.md): how to build each type of signature move, and what to do when its assets are missing.
- [motion-ux.md](../library/motion-ux.md): motion levels, the motion budget, the table for choosing a scroll technique, and the UX principles.
- [resources.md](../library/resources.md): component galleries and motion libraries, the default for each stack, and each license grade.
- [color.md](../library/color.md) and [icons.md](../library/icons.md): building the palette, and picking and using one icon set.

## Assets

- When an asset the direction needs is missing, follow "When the assets are missing" in [wow-types.md](../library/wow-types.md). Never fill an empty space with a stock photo.
- When the direction needs photos, video, an image sequence or a 3D model the user does not have, write an asset order. Start from `implementationRisk` in `chosen/concept.json`: each entry of `assets` the user still lacks gets a block, and each entry of `approximations` is a part to build for real now. Copy the [ASSET-ORDER template](../templates/ASSET-ORDER.md) into the job folder as `ASSET-ORDER.md`, and fill one block per asset: the scene, the size, ratio and format, the count (frames for a sequence), the color and mood, and where to get it. [asset-sources.md](../library/asset-sources.md) lists places the user can get assets from, with the date each was checked.
- Until the assets arrive, build with placeholders: a block of the right ratio, in the direction's colors, labelled with the asset's name. Keep the file names from the order's `Delivery` section, so the real files can replace the placeholders without code changes.
- Tell the user which parts are placeholders, and give them the asset order. The skill never makes, buys or downloads assets.

## Finish every screen and state

When the job has `behavior.json`, keep its visible outcomes and stable target IDs in the implementation. Use synthetic data and a local test entry point. Preserve the baseline and plan. If an acceptance condition changes, ask for a revised choice before recording a new baseline.

- Build every screen listed under `Screens` in `BRIEF.md`, following its still concept in `chosen/`. No screen should appear for the first time in the code.
- Build every state listed under `Required states` in `BRIEF.md`: empty, loading, error, narrow width and any others it names. An error, an empty state or a disabled control says why and what to do next, as the UX principles in [motion-ux.md](../library/motion-ux.md) describe.
- Only the primary screen has a signature move. The other screens stay quiet and reuse the direction's type, colors, spacing and layout principles.
- Keep the patterns listed under `Accepted patterns` in `DIRECTION.md`. Do not add common patterns the chosen concept did not have.
- Keep the cost named after `Accepted cost:` under `Chosen concept` in `DIRECTION.md` as the concept has it. The user chose it: do not repair it, and do not let it grow. A quiet button stays quiet and stays in view.
- Build what `Motion budget` in `DIRECTION.md` says remains under `prefers-reduced-motion`, and check both versions.

## Record licenses

For every font, icon set, component and library you brought in, record its license before you hand off. Copy the [REVIEW template](../templates/REVIEW.md) into the job folder as `REVIEW.md` if it is not there yet, and fill only its `Licenses` section now; the review stage fills the rest.

One line per item: the name, what it is used for, how it was installed, the license, the license grade from [resources.md](../library/resources.md) when it is listed there, and a link to the license. When an item's license allows its use only under conditions, say how this project meets them.

## Hand off

1. Run the review gate on the job folder:

   ```
   node <skill dir>/scripts/gate.mjs review <job dir>
   ```

   It must print `OK review`. Each `MISSING` line names a file or section to finish. Never fill one with filler just to pass.
2. Tell the user in a few lines how to open the result, what the signature move is and how to try it, which parts are placeholders waiting for assets, and the new dependencies with their licenses.
3. Go to the next stage: read [review.md](review.md) in this folder.

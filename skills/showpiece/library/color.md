# Color

How to build a palette for a direction. Start from the mood, give each color one role, check contrast by numbers, and write every value in OKLCH.

## Principles

### 1. Mood first, then the palette

Decide the mood before you pick a single color. Use the mood words from `Mood words` in `BRIEF.md`, and use the same mood vocabulary as the [type atlas](type-atlas.json), [moods.json](moods.json) in this folder, so the type and the colors of a concept answer the same words.

- **When to use:** always, on every concept.
- **When not to:** when the brand colors are fixed (`colorAnchor` in `fixedAxes`). Then the mood shapes only the support color, the proportions and where the accent appears.

### 2. Three roles: base, support, one accent

Every color has one job.

| Role | Job | Typical share of the visible area |
|---|---|---|
| Base | The ground: page background and large surfaces | 60% |
| Support | Text, secondary surfaces, borders, quiet structure | 30% |
| Accent | The one place the eye should go: the primary action, the signature move, the key number | 10% |

The default proportion is 60-30-10. When a direction departs from it, write the reason in `Color roles` in `DIRECTION.md`, for example "the accent is a full-bleed section color, so it covers 25%". The review measures the accent's share of the screen against `accentAreaWarn` in `direction.json` (15% by default) and asks for a reason above it.

- **When to use:** as the starting proportion for every concept.
- **When not to:** a direction built from flat color fields that change section by section. Each section then has its own base, and the reason goes into `DIRECTION.md`.

### 3. Contrasting color only where the eye should go

A complementary color or one of the opposite temperature pulls the eye. Use it only at the point the screen is about, and never raw: shift its lightness, lower its chroma, or move it to a neighbouring hue until it sits with the rest.

- **When to use:** one accent against a quiet base.
- **When not to:** spread over many small things (tags, icons, chart series), where it stops pointing anywhere.

### 4. Check contrast by numbers

Body text needs at least 4.5:1 against its background, large text at least 3:1. Check while you choose, not only at the end. The review measures the built screen with `measure.mjs`.

- **When to use:** every pairing of text and background, including text on the accent and text over images.
- **When not to:** never skip it. Purely decorative shapes carry no text and need no ratio.

### 5. Write values in OKLCH, and avoid pure white and pure black

OKLCH has three numbers: lightness (L), chroma (C) and hue (H). Because its lightness follows what the eye sees, you can change a hue and keep contrast predictable, and change chroma without the hue drifting.

- Write every palette value as `oklch(L C H)`, in `concept.json` and in the code.
- Avoid `#fff` and `#000`. Use a base and an ink tinted slightly toward the palette's hue: a near-white with a little chroma, a near-black that is not pure.
- Keep the base neutral and let one accent carry the color. The rest of the color comes from the content itself (product screens, photos), not from decoration.
- Use at most one gradient on a screen. To show several colors, use flat color fields, one per section.

## Tools

| Tool | Use it for | When to use | When not to | License |
|---|---|---|---|---|
| [OKLCH picker](https://oklch.com) | Picking and checking OKLCH values by eye | Building the three roles by hand | Deriving a full accessible scale: use Radix Colors or Leonardo | A web tool that installs nothing: license not verified — check before use |
| [Tailwind CSS colors](https://tailwindcss.com/docs/colors) | A full default palette written in OKLCH | A Tailwind project, as a source of steps | Shipping the default palette as it is. Clear it with `--color-*: initial` in `@theme` and define the product's own colors | MIT ([LICENSE](https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE)). Grade: free. Verified on 2026-12-14 |
| [Radix Colors](https://www.radix-ui.com/colors/docs/overview/installation) | 12-step scales in which each step has a job: 1 app background, 2 subtle background, 9 solid fills, 11 low-contrast text, 12 high-contrast text | Product UI that needs accessible steps and a dark mode from the start | A brand color that is already fixed: generate the scale from that color instead | MIT ([LICENSE](https://github.com/radix-ui/colors/blob/main/LICENSE)). Grade: free. Verified on 2026-12-14 |
| [Leonardo](https://github.com/adobe/leonardo) | Generating colors from a target contrast ratio | Deriving an accessible scale from a fixed brand color | Quick concepts, where it is more than you need | Apache-2.0 ([LICENSE](https://github.com/adobe/leonardo/blob/main/LICENSE)). Grade: free. Verified on 2026-12-14 |

Check the license again when you install a package, and record it in `Licenses` in `REVIEW.md`.

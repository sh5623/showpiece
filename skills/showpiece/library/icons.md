# Icons

Which icon set to use, and how to keep icons consistent. Every license below was read in the set's official license file on the date shown. Licenses change: read it again when you install, and record it in `Licenses` in `REVIEW.md`.

## Rules

1. **One set per screen,** and one set per product when you can. Sets differ in grid, stroke weight, corner shapes and visual weight, and mixing them shows at once.
2. **Match the stroke to the text.** Light or regular text sits well with a 1.5 px stroke; bolder interfaces with 2 px.
3. **Draw at the set's grid.** An icon designed on a 24 px grid turns to mush at 14 px. For small sizes, pick a set that has its own small cuts.
4. **No emoji in place of icons.**
5. **Do not repeat an icon in a rounded square on every feature card.**
6. **Hide decorative icons from assistive technology** (`aria-hidden="true"`), and give every icon-only button an accessible name.
7. **When the set lacks an icon, draw it** on the same grid with the same stroke. Never borrow one icon from another set.

## Sets

| Set | Character | Grid and stroke | Use when | Not when | License | Checked |
|---|---|---|---|---|---|---|
| [Lucide](https://lucide.dev/guide/) | Neutral, clean outlines | 24 px grid, 2 px stroke by default, adjustable | General product UI | You need filled variants or several weights | ISC ([LICENSE](https://github.com/lucide-icons/lucide/blob/main/LICENSE)). Grade: free | Verified on 2026-12-14 |
| [Phosphor](https://phosphoricons.com) | Soft and friendly | Six weights: Thin, Light, Regular, Bold, Fill, Duotone | Consumer apps, and design systems that need weight steps | Mixing weights at random on one screen. Pick one weight, plus Fill for selected states | MIT ([LICENSE](https://github.com/phosphor-icons/core/blob/main/LICENSE)). Grade: free | Verified on 2026-12-14 |
| [Tabler](https://tabler.io/icons) | Wide coverage, plain outlines | 24 px grid, 2 px stroke; the webfont also ships 1.5 and 1 px versions | Dashboards and admin screens that need many specific icons | Editorial or delicate directions, where it reads as generic | MIT ([LICENSE](https://github.com/tabler/tabler-icons/blob/main/LICENSE)). Grade: free | Verified on 2026-12-14 |
| [Heroicons](https://heroicons.com) | Tailwind's own set, small and polished | 24 px outline (1.5 px stroke) and solid, plus dedicated 20 px and 16 px solid cuts | Tailwind projects, and small sizes thanks to the dedicated cuts | Products that need many specialised icons: the set is small | MIT ([LICENSE](https://github.com/tailwindlabs/heroicons/blob/master/LICENSE)). Grade: free | Verified on 2026-12-14 |
| [Iconoir](https://iconoir.com) | Thin and delicate | 24 px grid, 1.5 px stroke; part of the set also has solid versions | Editorial, minimal and calm directions | Dense dashboards, where thin lines get lost | MIT ([LICENSE](https://github.com/iconoir-icons/iconoir/blob/main/LICENSE)). Grade: free | Verified on 2026-12-14 |
| [Remix Icon](https://remixicon.com) | Neutral, in line and fill pairs | Each icon comes as a line and a fill version | Tab bars and navigation that switch between line and fill | Logos or brand marks: its license forbids that use | Remix Icon License v1.0 ([License](https://github.com/Remix-Design/RemixIcon/blob/master/License)), from January 2026. Free in commercial and client projects. Selling the icons as a standalone pack, building a competing icon set, and using an icon as a logo or brand mark are not allowed. Grade: conditional | Verified on 2026-12-14 |
| [Hugeicons](https://hugeicons.com/docs) | Rounded outlines | Free set: Stroke Rounded style only | Friendly consumer products | You need other styles: those are in the paid Pro set | Free icons (the `@hugeicons/core-free-icons` package) are MIT under the [license agreement](https://hugeicons.com/license-agreement) effective 14 Sep 2026. Grade: free. Pro icons are paid per seat and may not be redistributed. Grade: paid | Verified on 2026-12-14 |
| [Iconify](https://icon-sets.iconify.design) | Not a set: one format and one loader for many sets | Depends on the set | Loading the one set you chose through a single tool | Picking icons from several sets because they are all in one place | The Iconify framework is MIT ([license](https://github.com/iconify/iconify/blob/main/license.txt)). Each set keeps its own license. Grade: check-each. Iconify's listing can lag behind a set's own license: on 2026-12-14 it still showed Remix Icon as Apache 2.0, so read the license in the set's own repository | Verified on 2026-12-14 |

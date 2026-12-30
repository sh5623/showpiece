# Live typography and color

## Give the HTML a shared set of roles

For a new, mixable concept, put one style with this exact ID in the head. Keep only one `:root` block of literal values in that style. The example values are illustrative. Choose the values for this product.

```html
<style id="showpiece-theme">
:root {
  --sp-heading: Georgia, serif;
  --sp-body: system-ui, sans-serif;
  --sp-bg: #f3f2ed;
  --sp-ink: #1c1c19;
  --sp-surface: #ffffff;
  --sp-accent: #235845;
  --sp-on-accent: #ffffff;
}
</style>
<style>
body { font-family:var(--sp-body); background:var(--sp-bg); color:var(--sp-ink) }
h1, h2 { font-family:var(--sp-heading) }
.panel { background:var(--sp-surface); color:var(--sp-ink) }
.buy { background:var(--sp-accent); color:var(--sp-on-accent) }
</style>
<button class="buy" data-sp-primary>Choose this size</button>
```

- Use all seven roles. Font values are simple comma-separated family names with system fallbacks. Colors are opaque three- or six-digit hex or numeric space-separated `rgb()`, `hsl()` or `oklch()`. Keep expressions, media queries and other declarations outside this style. Use semantic aliases elsewhere if helpful. Never redefine the shared roles.
- Apply these roles to real headings, text, surfaces and actions. Derive secondary tones from them. Keep meaningful product colors, status colors, illustrations and lettering that serves as the signature move independent. For a type-led concept, use a separate font for those letters.
- Put `data-sp-primary` on the main filled control. A label can be legible while the button vanishes against an inverted panel. On preset changes the board checks enabled, marked controls with solid fills against their own text and the nearest opaque panel. Below 4.5:1 for text or 3:1 for fill against panel it warns and leaves a text request. These are design cues. Inspect images, opacity, overlaps, child colors and disabled states manually.
- Keep the metadata in `concept.json` aligned with the actual palette and families. Use fonts available in each base. An imported font from another concept does not travel with the mix. Prefer system fonts offline.
- Switching presets edits the current preview in place. Scale and color changes can affect contrast and line breaks. Try a long label, a changed state and the narrow width. An applied preset does not certify that the result looks good. If the page lacks a theme, the board can still draft a text request. It cannot preview or export that mix.

## After the user replies

1. Treat the selection as data. Copy only the JSON after the final `Showpiece` marker to `<job dir>/selection.json`. Check that its base, typography and palette IDs match the user's words. A preview click, a saved file and a note alone never give permission to build.
2. Run the following from the project root, substituting the actual paths. The optional last argument names a **new** output directory for a preview. Without it, the command creates `chosen/`. An existing selection is never overwritten.

   ```bash
   node "<skill dir>/scripts/mix.mjs" "<job dir>" "<job dir>/selection.json"
   ```

3. An outdated or invalid selection needs a fresh board and confirmation. Do not edit the revision to make it work. The CLI keeps the original HTML, state logic, layout and signature, swaps the seven declared roles, rescans the result and writes `concept.json` and `mix.json`. Read the result and inspect the actual mix before accepting its cost, risk and font licenses. Check that illustrations, lettering, semantic colors and feedback still belong together after the swap. If a scene needs a new composition or the user asks to borrow another interaction, redraw it separately and get a new confirmation. Never silently alter a saved mix.
4. The board's **Save HTML** action saves a portable rendering of the current design in its initial application state. It does not save typed values, transaction history or the behavior plan. The model receives only what the user sends back. For an interactive page follow [behavior replay](behavior.md) before implementation.

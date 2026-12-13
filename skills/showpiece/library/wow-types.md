# Signature move types

The six types a signature move can take. For each: what it is, what it is built from, whether code alone can do it, what to do when the assets are missing, and which screens it suits. The concepts stage picks the type; the build stage reads this file to build it.

## Rules

1. **One signature move per screen.** Only the primary screen needs one. Everything around it stays quiet.
2. **It comes from the product verb.** The move shows what the product does, in the product's own content. If the same move would make sense on another product unchanged, it is not a signature move.
3. **Daily tools get a quiet type.** A screen used every day gets `type-led` or a small `product-demo`. Keep `scroll-narrative` for pages seen once.

## At a glance

| `wowType` | What it is | Code alone? | Assets it may need |
|---|---|---|---|
| `product-demo` | The screen works like the product itself | Yes | None beyond the real content |
| `scroll-narrative` | A pinned section where scenes unfold as the user scrolls | The mechanism, yes. The scene material is often an asset | Product photos, renders or frames for the scenes |
| `object-3d` | A character or a 3D object that reacts | Procedural shapes only | A 3D model (for example glTF) |
| `type-led` | The letters themselves are the picture | Yes, with free fonts | None. A paid typeface if a reference uses one |
| `material` | Material and atmosphere: photo, video, blur | Blur and gradients only | Photos or video |
| `frame-break` | The page breaks its own frame | Yes | None |

## When the assets are missing

- Check `Assets` in `BRIEF.md` first, and ask the user before you plan around an asset they do not have.
- Never fill an empty space with a stock photo.
- Switch to a type that code alone can do, or build an approximation and say on the page and in your report that it is one.
- When the direction keeps a type that needs assets, write an asset order (see [build.md](../stages/build.md)) and build with placeholders until the assets arrive.

## The six types

### product-demo

The first view lets the visitor do the product's verb with sample data: type a sentence and watch it get parsed, pick a color and see the wall repaint, drag a booking into a free slot.

- **Built from:** a small state machine (a reducer or a plain state object) with timers for an auto-play loop that stops as soon as the user acts; pointer events; CSS custom properties to switch a theme live; native inputs such as range and select, styled to the direction.
- **Code alone:** yes.
- **Assets:** none beyond the real content from `Functions and content` in `BRIEF.md`.
- **Missing assets:** nothing to replace. Build a working, scaled-down piece of the product instead of a screenshot. Use a screen recording only when the user supplies one.
- **Suits:** almost any screen. On a daily tool keep it small: one live preview, not a guided tour.
- **When to use:** the verb can be shown in under ten seconds of interaction.
- **When not to:** the product has nothing visible to touch (a background service, an API), or the demo would need real accounts or data. Use `type-led` instead.

### scroll-narrative

A section stays pinned while scenes change with scroll progress: a product assembles, scattered items gather into one place, a paragraph darkens word by word as it is read.

- **Built from:** `position: sticky` inside a tall parent (roughly 300 to 600 viewport heights); scroll progress mapped to the scene through CSS scroll-driven animations, Motion `useScroll` or GSAP ScrollTrigger with scrub; text split into words, never letters. See the technique table in [motion-ux.md](motion-ux.md).
- **Code alone:** the mechanism, yes. The scene material (product photos, renders, a frame sequence) is usually an asset.
- **Missing assets:** build the scenes from type, shapes and color fields, or from small working pieces of the UI. When the direction needs real frames, order them.
- **Suits:** pages seen once: launches, product stories, campaign pages.
- **When to use:** the product has an order worth telling (before and after, step by step, parts into a whole).
- **When not to:** daily tools, documentation, forms, dashboards. On mobile, unpin it or shorten it and keep the move as stacked scenes or a progress bar. Under `prefers-reduced-motion`, show the scenes as still sections.

### object-3d

One object or character on the page reacts to the user: it turns with the pointer, looks at the cursor, opens up on scroll.

- **Built from:** React Three Fiber with drei, or three.js; pointer tracking; shaders with signed distance functions for procedural forms. For a lighter version, an SVG and CSS approximation: layered elements with perspective, eyes that follow the pointer, highlights made with gradients.
- **Code alone:** procedural shapes only (spheres, blobs, extruded type, flat cards in space). A modelled or rigged object is an asset.
- **Missing assets:** approximate with SVG and CSS and say that it is an approximation, or order the model.
- **Suits:** products that are physical objects or spaces (hardware, furniture, places), and brands whose identity is one object or character.
- **When to use:** the object is the product, or the product's character.
- **When not to:** decoration unrelated to the product (floating spheres, globes, particle fields); the largest element of the first view on low-end phones; daily tools. Give it a still poster image, stop rendering off screen, and show a still scene under `prefers-reduced-motion`.

### type-led

The letters carry the picture: a headline at a scale that fills the view, a variable font whose weight or width follows the pointer, shapes or small images set into a line of text, a deliberate misalignment between two typefaces.

- **Built from:** variable fonts (`font-variation-settings` on weight or width axes), words wrapped in spans, inline shapes, `text-wrap: balance`, large contrast between type sizes.
- **Code alone:** yes, with free fonts loaded through their own install method and their license recorded.
- **Missing assets:** when a reference uses a paid typeface, take the closest free one and correct its letter-spacing and weight.
- **Suits:** daily tools in its quiet form (scale and weight contrast, no movement), editorial pages, portfolios, type and writing products.
- **When to use:** the product is about words, or the content is short and strong.
- **When not to:** long running text, or a screen in a script the display face does not cover (pair a display face for that script too). Avoid animating single letters: splitting words into letters can break how screen readers read them. Split into words or lines.

### material

Material and atmosphere make the feeling: a full-bleed photo or video, layered blur at the edges, a slow blur-in reveal.

- **Built from:** `<video muted loop playsinline>` with a poster image; layered `backdrop-filter` with `mask-image` for edge blur; gradients and grain.
- **Code alone:** blur and gradients only. Photos and video are assets.
- **Missing assets:** ask the user for them. Without them, move the direction to color fields, type and shapes, and never fill with stock photos. When the direction keeps this type, order the assets.
- **Suits:** products you feel through the senses: paint, food, travel, places, fashion.
- **When to use:** the user has, or will get, photos or video that are about the product.
- **When not to:** daily tools; screens where text must stay readable over moving pictures; pages that must load fast on weak connections. Under `prefers-reduced-motion`, show the poster instead of the video.

### frame-break

The page changes its own frame: a marketing page that is shaped like the app, a fixed rail with a scrolling panel beside it, a page that is only two screens long, a live clock or ticker in the frame.

- **Built from:** a fixed rail and an inner scrolling panel; a custom cursor through `pointermove` (the system cursor stays on inputs and links); live values; a drastic cut in length.
- **Code alone:** yes.
- **Assets:** none.
- **Suits:** portfolios, studios, products with an unusual shape, pages seen once.
- **When to use:** the product's own structure is the idea worth showing.
- **When not to:** forms, checkout, settings: anything where people rely on the familiar frame. A custom cursor does nothing on touch screens, so the page must work without it.

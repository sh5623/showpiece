# Implementation resources

Component galleries, motion libraries and spacing tools worth knowing, what each is good for, what turns into a cliché when it is overused, and what its license allows. This file holds names, links and license notes only. It bundles no third-party code: install everything through its own install guide, into the user's project.

## License grades

Every entry carries one grade, the license it rests on, and the date the official license was read. Licenses change: read the license again when you install, and record what you used in `Licenses` in `REVIEW.md`.

| Grade | Means | What to do |
|---|---|---|
| free | A permissive open-source license (MIT, ISC, Apache-2.0), or a feature built into the browser. | Use it. Keep the license notice that comes with the code. |
| conditional | Free for ordinary websites and apps, including commercial ones, with restrictions on redistribution or competing products. | Use it in the user's site or app. Do not use it in work that redistributes it: templates, UI kits, themes for sale, open-source component libraries. |
| check-each | Each item carries its own license, set by its author. | Read the license of each item when you take it, and record it. |
| paid | Needs a purchase or a paid account. | Use it only when the user already has it or decides to buy it. Never buy anything for the user. |

## Before you add one

- A gallery component is copied into the project as source. Change its colors, type, radius and wording to the direction before it ships.
- One eye-catching component per screen. Two or three gallery effects on one screen are a cliché in themselves.
- Add a dependency only when `DIRECTION.md` needs it, and tell the user its name, why it is needed and its license.
- Prefer what the project already has. A second animation library for one effect is rarely worth it.

## Component galleries

### shadcn/ui

- **Good for:** the functional base: forms, dialogs, menus, tables, with accessible behaviour. It copies components into the project as source instead of installing a package, and several galleries below install through its command line tool.
- **When to use:** a React project that needs dependable functional components.
- **When not to:** a project without React, or when the default theme would ship as it is.
- **Overused, it becomes:** the untouched default theme (neutral palette, default radius and shadows) that many generated sites share.
- **License:** MIT ([LICENSE](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md)). Grade: free. Verified on 2026-12-14.
- **Install:** [installation guide](https://ui.shadcn.com/docs/installation)

### Magic UI

- **Good for:** small animated pieces that sit next to shadcn/ui: marquees, number tickers, border effects, animated beams.
- **When to use:** a shadcn/ui project that needs one animated detail. Its license is the least restrictive of the galleries here.
- **When not to:** when the screen would end up with a logo marquee, a number ticker and a shimmering button together.
- **Overused, it becomes:** the stock SaaS landing page: scrolling logo strip, counting numbers, shimmering button, glowing bento grid.
- **License:** MIT ([LICENSE](https://github.com/magicuidesign/magicui/blob/main/LICENSE.md)). Grade: free. Verified on 2026-12-14.
- **Install:** [installation guide](https://magicui.design/docs/installation)

### Motion Primitives

- **Good for:** small, restrained interaction pieces built on Motion: panels that morph, text effects, dialogs that grow out of their trigger.
- **When to use:** micro-interactions in product screens. The quietest of the galleries here.
- **When not to:** a hero that needs a strong move. Its effects are small on purpose.
- **Overused, it becomes:** an interface where every panel morphs and every element springs, including actions repeated all day.
- **License:** MIT ([LICENCE](https://github.com/ibelick/motion-primitives/blob/main/LICENCE.md)). Grade: free. Verified on 2026-12-14.
- **Install:** [installation guide](https://motion-primitives.com/docs/installation)

### React Bits

- **Good for:** text animations, animated backgrounds and showy single components. Each installs as source, in JavaScript or TypeScript and with plain CSS or Tailwind.
- **When to use:** one point of character on a page: one hero background, one headline effect.
- **When not to:** body content, dashboards, repeated elements, and any work that redistributes the components (templates, UI kits, component libraries).
- **Overused, it becomes:** aurora, beam, particle and blob backgrounds; gradient or shimmering text; typed or letter-split headlines; count-up numbers; a spotlight or tilt on every card.
- **License:** MIT with the Commons Clause ([LICENSE](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)). Use in applications, websites and products, commercial ones included, is allowed. Selling, sublicensing or redistributing the components themselves, alone, in a bundle or as a port, is not. Grade: conditional. Verified on 2026-12-14.
- **Install:** [installation guide](https://reactbits.dev/get-started/installation)

### Aceternity UI

- **Good for:** showy copy-in components built on Tailwind and Motion: 3D cards, scroll-linked heroes, spotlight effects.
- **When to use:** one scene of a launch or presentation page.
- **When not to:** restrained product screens, and building themes, templates or UI kits for sale.
- **Overused, it becomes:** spotlight and beam backgrounds, a bento grid with glow, endlessly moving cards, typewriter text: the most repeated look of AI and SaaS landing pages.
- **License:** the Aceternity License, not MIT ([licence page](https://ui.aceternity.com/licence)). It covers every item on the site, free or paid. Unlimited end products for you or your clients, commercial included, are allowed. Redistributing an item or its source, selling it on any marketplace, and making themes or templates for sale are not. Some items contain third-party parts under their own licenses. Grade: conditional. Verified on 2026-12-14.
- **Install:** [installation guide](https://ui.aceternity.com/docs/cli)

### 21st.dev

- **Good for:** comparing many community versions of one block, such as a pricing table or a hero, published in the shadcn/ui registry format.
- **When to use:** you want options for one specific block and will check each item's license.
- **When not to:** importing many components without checking each license, or mixing components from many authors on one screen, which leaves no common voice. The free plan limits how many items you can copy a day.
- **Overused, it becomes:** hero and pricing sections that look like every other landing page.
- **License:** its [terms](https://21st.dev/terms) say component code stays owned or licensed by its author, while the site's own demos and previews may not be reused. Grade: check-each. Verified on 2026-12-14.
- **Install:** each component page gives its own install command: [21st.dev](https://21st.dev)

## Motion libraries

How to choose between the scroll techniques, with their mobile and accessibility notes, is in [motion-ux.md](motion-ux.md).

### CSS scroll-driven animations

- **Good for:** scroll-linked effects with no JavaScript: progress bars, header changes, light parallax, one-time reveals.
- **When to use:** simple scroll effects, and single-file concepts that must not load a library.
- **When not to:** complex pinned sequences, or scrubbing that needs smoothing.
- **Overused, it becomes:** parallax on everything and the same reveal on every section.
- **License:** a web platform feature built into browsers; there is nothing to license or install. Grade: free. Verified on 2026-12-14.
- **Install:** [MDN guide](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations)

### View Transitions API

- **Good for:** connecting the same element between two states or two pages: list to detail, tab to tab, filter changes.
- **When to use:** keeping the user's place when the screen changes. Browsers without it simply switch, so it is safe to add.
- **When not to:** scroll effects, transitions that run long, actions repeated many times in a row.
- **Overused, it becomes:** slow morphs on every click.
- **Support:** MDN's compatibility data (checked on 2026-12-14) lists same-document transitions from Chrome 111, Safari 18 and Firefox 144, and transitions between pages (the `@view-transition` rule) from Chrome 126, Safari 18.2 and Firefox 162.
- **License:** a web platform feature built into browsers; there is nothing to license or install. Grade: free. Verified on 2026-12-14.
- **Install:** [MDN guide](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API)

### Motion

- **Good for:** state changes, layout animations, gestures and scroll-linked values, mainly in React, with JavaScript and Vue versions too.
- **When to use:** `M1` and `M2` work in a React project, and scroll effects scoped to one component.
- **When not to:** long pinned timelines with many elements, which GSAP handles better.
- **Overused, it becomes:** the same fade-up on every section, and springy movement on everything.
- **License:** MIT ([LICENSE](https://github.com/motiondivision/motion/blob/main/LICENSE.md)). Grade: free. Verified on 2026-12-14. Motion+ is a separate paid product (see "Paid add-ons").
- **Install:** [installation guide](https://motion.dev/docs/react-installation)

### GSAP (with ScrollTrigger)

- **Good for:** timelines tied to scroll: pinning, scrubbing, snapping, ordered sequences, horizontal sections, driving an image sequence. All its plugins, including the text and SVG ones, come under the same license.
- **When to use:** `M3` work and pinned sections where several elements move in order.
- **When not to:** a progress bar or a simple reveal, or one scroll effect in a project that already has Motion.
- **Overused, it becomes:** everything pinned, the page taking over the scroll, and a letter-by-letter reveal on every heading.
- **License:** the Standard "No Charge" GSAP License ([license page](https://gsap.com/community/standard-license/), effective April 30, 2025). Free for commercial and non-commercial websites and apps. Using it in a visual, no-code animation builder that competes with Webflow needs written consent, and its notices must stay in place. Grade: conditional. Verified on 2026-12-14.
- **Install:** [installation guide](https://gsap.com/docs/v3/Installation/), and for React [the GSAP React guide](https://gsap.com/resources/React/)

### Lenis

- **Good for:** smooth, inertial scrolling over the browser's own scroll.
- **When to use:** brand, portfolio and campaign pages that use scroll effects, and WebGL that must stay in sync with the page.
- **When not to:** dashboards, documents, forms, apps with nested scroll areas, pages using CSS scroll snap.
- **Overused, it becomes:** a floaty, delayed scroll on pages people use for work.
- **License:** MIT ([LICENSE](https://github.com/darkroomengineering/lenis/blob/main/LICENSE)). Grade: free. Verified on 2026-12-14.
- **Install:** [README](https://github.com/darkroomengineering/lenis)

### three.js, React Three Fiber and drei

- **Good for:** real 3D in the browser. three.js is the engine, React Three Fiber renders it from React, and drei adds ready-made helpers (camera controls, loaders, scroll-linked scenes, performance tools).
- **When to use:** the product is a physical object or a space, or one 3D scene is the heart of the brand (`object-3d` in [wow-types.md](wow-types.md)).
- **When not to:** decoration, the largest element of the first view, audiences mostly on low-end phones.
- **Overused, it becomes:** floating spheres, spinning globes and particle fields that have nothing to do with the product.
- **License:** three.js MIT ([LICENSE](https://github.com/mrdoob/three.js/blob/dev/LICENSE)), React Three Fiber MIT ([LICENSE](https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE)), drei MIT ([LICENSE](https://github.com/pmndrs/drei/blob/master/LICENSE)). Grade: free. Verified on 2026-12-14.
- **Install:** [React Three Fiber installation](https://r3f.docs.pmnd.rs/getting-started/installation), [three.js installation](https://threejs.org/docs/#manual/en/introduction/Installation), [drei](https://drei.docs.pmnd.rs/getting-started/introduction)

### Rive

- **Good for:** interactive graphics whose states answer input: a character that reacts, an icon with several states, onboarding scenes.
- **When to use:** the user has a `.riv` file made in the Rive editor.
- **When not to:** there is no source file. An agent cannot make one; draw the piece with SVG and CSS instead.
- **Overused, it becomes:** a mascot reacting on every screen.
- **License:** the web runtime is MIT ([LICENSE](https://github.com/rive-app/rive-wasm/blob/master/LICENSE)). Grade: free. Verified on 2026-12-14. The Rive editor, where `.riv` files are made, is a separate product: license not verified — check before use.
- **Install:** [web runtime guide](https://rive.app/docs/runtimes/web/web-js)

### Lottie (lottie-web and dotLottie)

- **Good for:** playing a finished animation: a loader, a success mark, an empty-state illustration.
- **When to use:** the user has the animation file.
- **When not to:** interaction with many states, or several large animation files on one screen.
- **Overused, it becomes:** stock animations from a marketplace (confetti, waving hands, bouncing checkmarks) that every product already uses.
- **License:** the players are MIT: lottie-web ([LICENSE](https://github.com/airbnb/lottie-web/blob/master/LICENSE.md)) and dotlottie-web ([LICENSE](https://github.com/LottieFiles/dotlottie-web/blob/main/LICENSE)). Grade: free. Verified on 2026-12-14. Animation files are a different matter: free public files on LottieFiles come under its [Lottie Simple License](https://lottiefiles.com/page/license), which allows commercial use without credit but forbids compiling the files into a competing service, and other files have their own terms. Grade for files: check-each. Verified on 2026-12-14.
- **Install:** [dotlottie-web README](https://github.com/LottieFiles/dotlottie-web), [lottie-web README](https://github.com/airbnb/lottie-web)

## Spacing and size

These are practices rather than products. Only Utopia is a tool, and it installs nothing in the project.

| Practice | Good for | When to use | When not to |
|---|---|---|---|
| A 4 or 8 px grid | Rhythm and alignment: every gap is a multiple of 4 px, mostly of 8 px. | Product screens, dashboards, forms and tables, where alignment matters. | The large gaps of a marketing page, which read better as fluid steps. |
| Fluid type and space | Sizes and gaps that grow smoothly between a minimum and a maximum width with `clamp()`, so you do not rewrite sizes at every breakpoint. [Utopia](https://utopia.fyi), a web calculator, outputs a type scale and a matching space scale as CSS custom properties; Utopia: license not verified — check before use. Sizes in `cqi` units need an ancestor with `container-type: inline-size`; without one they are measured against the viewport. | Landing and editorial pages, where headings should be much larger on wide screens. | Data screens whose density must stay fixed: text that grows with the window makes tables shift. |
| Container queries | A component that changes its layout by the size of its container instead of the window (`container-type` and `@container`), built into browsers. MDN's compatibility data lists size queries from Chrome 105, Safari 16 and Firefox 110 (checked on 2026-12-14). | The same card in a narrow sidebar and a wide main column; reusable components. | The page's overall skeleton, which belongs to media queries and the grid. |
| Section spacing | Marking chapters on a long page: large gaps between sections, around 140 to 160 px at 1440 px wide, and switching between light and dark sections. | Landing pages and stories. Change the form from section to section as well: the same layout twice in a row reads as a template. | Product screens, which keep to the grid steps. |

## Paid add-ons

Use these only when the user already has them or decides to buy them.

| Product | What it adds | Grade | Checked |
|---|---|---|---|
| [Motion+](https://motion.dev/plus) | Premium Motion components and examples, one-time payment | paid | Verified on 2026-12-14 |
| [React Bits Pro](https://pro.reactbits.dev) | Components, page blocks and templates beyond the free set, lifetime access | paid | Verified on 2026-12-14 |
| [Aceternity UI Pro](https://ui.aceternity.com/pricing) | Blocks and templates, one-time payment for a year or for life | paid | Verified on 2026-12-14 |

## Defaults by stack

| Stack | Default |
|---|---|
| React with Motion already installed | Scroll effects with Motion `useScroll` too. Add GSAP only for a pinned timeline. |
| React with complex pinned sequences | GSAP ScrollTrigger through `useGSAP`. Add Lenis only when the page needs smooth scrolling. |
| A single HTML file (concepts) | CSS scroll-driven animations with an `@supports` fallback. At most one library from a CDN. |
| Tailwind CSS v4 | Clear the default palette and define the product's colors ([color.md](color.md)). Fluid type sizes as `clamp()` tokens. |
| shadcn/ui base | Functional components from shadcn/ui. Motion details from Magic UI or Motion Primitives first (free). React Bits or Aceternity UI (conditional) at one point only, with the license recorded. |
| Vue, Svelte or plain JavaScript | CSS first. GSAP and Lenis work without a framework, and Motion has a JavaScript version. |

## Starting points by kind of product

A starting point, never the answer: `BRIEF.md` and the chosen concept come first. Icon sets are described in [icons.md](icons.md).

| Kind of product | Motion level | Scroll technique | Icons | Color approach |
|---|---|---|---|---|
| Admin screens, dashboards | `M0`–`M1` | None | Tabler or Lucide | A step scale with fixed roles per step |
| B2B product screens | `M1` | View transitions from list to detail | Lucide | One brand color and a neutral scale |
| Marketing landing page | `M2` | CSS `view()`, at most one pinned section | Lucide, or Phosphor in one weight | One dominant color and one sharp accent |
| Product showcase (hardware, goods) | `M3` | Canvas image sequence with GSAP pinning, Lenis optional | Hardly any | Colors taken from the product photos, neutral ground |
| Editorial and long reading | `M1` | A CSS `scroll()` progress bar at most | Iconoir, or none | Ink, paper and one accent |
| Portfolio, studio | `M2`–`M3` | GSAP ScrollTrigger with Lenis, line reveals | None, or drawn for the site | One bold color, or black and white |
| Developer tools and docs | `M0`–`M1` | None | Lucide | Dark first, accent from the code colors |
| Commerce | `M1` | View transitions from product to detail | Phosphor, or Remix Icon for line and fill pairs | Product photos lead, the interface stays neutral |
| Finance | `M1` | None | Lucide or Tabler | A scale built for contrast |
| Public services, education | `M0`–`M1` | None | Tabler | Contrast above the minimum everywhere |
| Consumer apps | `M1`–`M2` | Rive or Lottie when the files exist | Phosphor, or the free Hugeicons set | Up to two bright accents |
| One-page campaign (single HTML) | `M2`–`M3` | CSS scroll-driven animations, no dependency | None | Two bold colors |

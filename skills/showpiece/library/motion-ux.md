# Motion and UX

How much moves, how fast, with which technique, and the UX rules every screen keeps. The motion level and budget chosen here go into `Motion budget` in `DIRECTION.md`; the review measures the built screen against them.

## Motion levels

| Level | What moves | Typical tools | Suits |
|---|---|---|---|
| `M0` none | Nothing. State changes are instant. | — | Actions repeated all day, keyboard-driven work |
| `M1` state changes only | Hover, open, close, toasts, selection. Short, using `transform` and `opacity`. | CSS transitions, Motion | Product screens and daily tools |
| `M2` one staged moment | One reveal when the page loads, and one or two points that appear on scroll. | CSS `view()` timelines, Motion `whileInView` | Landing pages, product pages |
| `M3` scroll narrative | Pinned sections, scrubbed timelines, horizontal sections, image sequences. Motion is the main act. | GSAP ScrollTrigger (with Lenis if needed), canvas | Launches and stories seen once |

Pick the level from `Users and frequency` in `BRIEF.md`: a tool used every day gets `M0` or `M1`, a page seen once can take `M2` or `M3`.

## Motion budget

- **One load sequence**, at most **two pinned scroll scenes**, and everything else is a response to what the user does.
- **The more often an action happens, the less it moves.** Put the signature move on a moment seen once, never on an action repeated many times a day.
- **Responses within 400ms.** Most interface transitions stay under 300ms with an ease-out curve. Dropdowns and menus take **150–250ms**.
- **Exits are shorter than entrances.** What leaves gets out of the way faster than what arrives.
- **Animate `transform` and `opacity`.** List the properties that change; never transition every property at once. Animating width, height or top costs layout work on every frame.
- **On mobile, unpin or shorten pinned sections, but keep the signature move.** A pinned scene can become a progress bar or stacked scenes.
- **Decide what `prefers-reduced-motion` keeps.** Reduced motion means less, not nothing: keep fades and state changes that explain what happened, remove movement across the screen, parallax and scrubbed sequences (show still frames instead). Anything that moves for more than five seconds gets a pause control.
- Do not animate actions started from the keyboard, or actions the user repeats in quick succession.

## Choosing a scroll technique

| You want | First choice | Second choice | Avoid |
|---|---|---|---|
| Reading progress bar, shrinking header, light parallax | CSS scroll-driven animations (`scroll()`) | Motion `useScroll` | Adding GSAP only for this |
| An element appearing once as it enters | CSS `view()` timeline, or Motion `whileInView` | GSAP ScrollTrigger with `toggleActions` | The same fade-up on every section |
| Scroll values driving React state or styles | Motion `useScroll` with `useTransform` | GSAP | Setting state in a `scroll` event listener |
| A pinned section with several steps in order | GSAP ScrollTrigger timeline | CSS `position: sticky` with `view()` | Forcing a complex sequence out of CSS alone |
| A horizontal section | A sticky wrapper with progress mapped to `translateX` | GSAP `containerAnimation` | Forcing sideways movement on mobile |
| "Scrolling plays it like a video" (a product turning or coming apart) | Canvas image sequence | Scrubbing `video.currentTime` | Scrubbing a video encoded with long keyframe intervals |
| A 3D scene that answers scroll | React Three Fiber with drei `ScrollControls` | Rive | Decorative 3D in the largest element of the first view |
| Inertia for the whole page | Lenis | GSAP ScrollSmoother | Documents, dashboards and forms |

Licenses and install links for these libraries are in [resources.md](resources.md).

### CSS scroll-driven animations

Ties CSS keyframes to scroll progress with `animation-timeline: scroll()` or `view()`. No JavaScript, and it runs off the main thread.

- **When to use:** progress bars, header changes, light parallax, one-time reveals. Best for single-file concepts, because it needs no dependency.
- **When not to:** complex sequences inside a pinned section, or scrubbing that needs smoothing.
- **Support:** MDN's compatibility data lists `animation-timeline` from Chrome 115, Safari 26 and Firefox 159 (checked on 2026-12-14). Older browsers ignore it, so wrap the effect in `@supports (animation-timeline: scroll())` and let the fallback show the final state with no motion.
- **Notes:** declare `animation-timeline` after the `animation` shorthand, which resets it to `auto`. Build pinning with `position: sticky`.
- **Mobile:** use `svh` or `dvh` units for tall sections so the address bar does not make them jump.
- **Accessibility:** put the keyframes inside `@media (prefers-reduced-motion: no-preference)`.

### Motion `useScroll`

Gives React a scroll progress value that `useTransform` maps to styles. Motion uses the browser's native scroll timeline where it can.

- **When to use:** a React project that already uses Motion; scroll effects scoped to a component (a card's parallax, a section's progress, steps inside a sticky section).
- **When not to:** long pinned timelines with many elements (GSAP handles these better), or a single HTML file without React.
- **Notes:** pass motion values straight to `style`; never copy them into React state. For imperative drawing, such as a canvas, listen with `useMotionValueEvent`.
- **Mobile:** keep transforms small; check that sticky parts do not jump when the address bar moves.
- **Accessibility:** branch with the `useReducedMotion` hook and show the end state.

### GSAP ScrollTrigger

Ties a timeline to scroll position. Strong at pinning, scrubbing, snapping and ordered sequences.

- **When to use:** a pinned section where several elements move in order, horizontal sections, driving an image sequence, line-by-line text reveals.
- **When not to:** a progress bar or a simple reveal (CSS is enough), or one scroll effect in a project that already uses Motion.
- **Notes:** in React, use the `useGSAP()` hook from `@gsap/react`, which cleans up after itself, and scope selectors to a container. Branch for screen sizes and reduced motion with `gsap.matchMedia()`.
- **Mobile:** the address bar changes the viewport height and pinned sections can jump. `ScrollTrigger.config({ ignoreMobileResize: true })` is the first fix. Test on a real phone, and say in the report that this was not checked if you could not.
- **Accessibility:** a long pinned section feels stuck to keyboard users. Keep it short and give a way to skip past it. Under reduced motion, show the end state of each step.

### Canvas image sequence

Splits a video into frames, preloads them, and draws the frame that matches scroll progress onto a `<canvas>`. The most consistent "scroll plays it like a video" effect across browsers.

- **When to use:** a product shown turning, opening or assembling, where the picture must follow scroll exactly.
- **When not to:** hundreds of frames in the first view, content-first screens, audiences mostly on low-end phones. It adds many requests and a lot of data.
- **Notes:** draw only when the frame index changes, and never hold the frame index in React state. Show the first frame as a normal `<img>` poster and put the canvas over it, so the first view loads fast. Load a few frames first and the rest in the background.
- **Mobile:** a decoded frame takes width × height × 4 bytes of memory (about 8 MB for 1920 × 1080), whatever its file size. Use fewer, smaller frames on phones and cap the pixel ratio, or the browser tab can crash.
- **Accessibility:** under reduced motion, show one still frame, or two or three. A canvas has no text, so give the same content as text on the page.
- **Instead of scrubbing video:** scrubbing `video.currentTime` is lighter but stutters unless every frame is a keyframe, needs both mp4 and webm, and is unreliable on iPhones. Use it only for short desktop-first sections, with an image fallback.

### Lenis (smooth scrolling)

Adds inertia on top of the browser's own scrolling, so `position: sticky` and anchor links keep working.

- **When to use:** brand, portfolio and campaign pages where scroll effects need one consistent feel, or when WebGL must stay in sync with page scroll.
- **When not to:** dashboards, documents, forms, apps with many nested scroll areas, and pages using CSS scroll snap.
- **Mobile:** leave touch scrolling native, which is the default.
- **Accessibility:** it turns smoothing off under reduced motion by default. Keep that default.

## Scroll patterns

| Pattern | How to build it | Mobile | Accessibility |
|---|---|---|---|
| Pinned section | `position: sticky` in a tall parent; GSAP `pin` for complex sequences | `svh`/`dvh` units; shorten or unpin | Keep it short; offer a way past it |
| Horizontal section | Sticky wrapper, progress mapped to `translateX` | Stack vertically, or use native horizontal scroll with snap | Transforms move pixels, not the DOM order: check that focus never lands on an off-screen card |
| Parallax | `transform` only, small distances, CSS `scroll()` | Turn it off or reduce it on touch | Remove it under reduced motion |
| Text reveal | Mask lines or words (`overflow: hidden` with `translateY`) | Headings only; splitting creates many nodes | Never split into letters, and never split sentences that contain links |
| Count-up numbers, typed headlines | — | — | Use only for numbers that matter, and show the final value to assistive technology |

## UX principles

Every screen keeps these, at every motion level.

- **Never lose the user's place.** When the screen changes, connect the element that stays (the [View Transitions API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) does this, and browsers without it switch without animation). Keep the primary button in a fixed place. Keep the scroll position when the user comes back.
- **Give feedback through state, not words.** Show selected, in progress and done on the element itself before adding a message.
- **Fewer choices, bigger targets.** Cut options to what the screen purpose needs, and make what can be pressed easy to hit.
- **Say why, and what to do next.** Errors, empty states and disabled controls tell the user why nothing happened and what they can do now.

## Before you ship motion

- Would the content come across less well without this motion? If not, remove it.
- Does the same entrance effect repeat on three or more sections? Keep one.
- Is it decided what stays and what goes under `prefers-reduced-motion`?
- Does mobile get the same effect or a fallback? Pinned, horizontal and sequence sections default to a fallback.
- Is the largest element of the first view a still image or text? A canvas, video or WebGL scene there needs a poster.
- Is each motion library's license recorded in `Licenses` in `REVIEW.md`?

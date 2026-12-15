# Critique

Ten questions about craft that the measurements cannot see and the [pass check](pass-check.md) does not ask. A reviewer who did not build the screens answers them from the captures, as Part 3 of [reviewer-prompt.md](../references/reviewer-prompt.md). They find defects a designer would point at. They do not produce a score, and they do not decide whether the design is the right one: [design-judgment.md](design-judgment.md) keeps those judgments apart.

## How to answer

- Answer each question `pass`, `minor`, `major`, `accepted` or `N/A`.
  - `minor`: a designer would point at it, and the visitor still gets through.
  - `major`: it gets in the way of what `Screen purpose` in `BRIEF.md` asks, or makes the screen look unfinished.
  - `N/A` always comes with a reason, such as "no images on this screen" or "not visible in the captures".
- Give the evidence for every `minor` and `major`: which capture, and where on it.
- Before you call something a defect, read `Chosen concept` and `Accepted patterns` in `DIRECTION.md`. A cost the user accepted with the concept is answered `accepted`, with the line of `DIRECTION.md` that records it. It is not a defect and is not fixed.
- A thing the chosen concept did not have and the build added is a defect, whatever reason could be given for it now.
- Judge only what the captures show. List the findings. Never add them up.
- A habit that is merely common is not a finding by itself: an arrow on a button, a numbered label, a face many pages use. The pattern scan lists those, and the user has already seen them on the board. Here the question is whether the thing does a job on this screen.

## Questions

Structure:

- **C1. Emphasis.** Does the eye land first on what `Screen purpose` puts first, and second on what supports it? `major` looks like two elements competing for first place, or a primary action that has to be searched for.
- **C2. Composition.** Do edges line up, do related things sit together, and do the gaps follow a scale? `minor` looks like one block off the grid or one gap unlike its neighbours; `major` like a view with no visible order.

Visual craft:

- **C3. Finish.** Is anything clipped, overlapping, cut off by its neighbour, misspelled, or left as a placeholder that is not in `ASSET-ORDER.md`? Each one is at least `minor`; one in the first view is `major`.
- **C4. Consistency.** Does the same thing look the same everywhere: buttons, corner radii, icon weight, heading styles, spacing steps? Count the variants you can see.
- **C5. Pictures, icons and graphics.** Does each picture or graphic say something about this product? Is there one icon set, and is nothing stretched, blurred or low in detail? A graphic that could sit on any product is `minor`; one that takes the largest area of the first view is `major`.
- **C6. Brand fit.** Would someone who knows the `Mood words` and the audience in `BRIEF.md` recognise this as that brand? Does the look suit what is offered, the way a bank and a festival must not look alike?
- **C7. Text over pictures.** Is every line that sits on a photo, a video or a gradient easy to read everywhere it sits? The contrast measurement leaves these out, so this question is the only check they get.

Content and use:

- **C8. Labels and headings that say something.** Does each small label above a heading add something the heading does not say? Is each heading a statement about this product, or a slogan that would fit another one, such as two short parallel phrases? A label that repeats its heading is `minor` once and `major` when most sections do it.
- **C9. Boxes and centring with a reason.** Are bordered or filled boxes used where the content is a set of like items, or is nearly everything boxed? Is centring chosen where it suits the content, or applied to every heading? `minor` when it weakens the hierarchy, `major` when the reader can no longer tell what matters.
- **C10. Affordance.** Can you tell what can be pressed, which state it is in, and what will happen next? For a form: are the fields labelled, and do the error and the confirmation say what happened?

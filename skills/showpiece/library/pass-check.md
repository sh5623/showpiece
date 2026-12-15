# Pass check

Twelve questions a reviewer answers by looking at the captures of the built screens. They come from a study of well-made sites, so a screen is judged against them rather than by taste. Questions 1–10 apply to every job. Questions 11–12 are for app screens, the tools people come back to; on a page seen once, such as a landing page, answer them N/A with that reason. The [critique](critique-rubric.md) asks about craft in a second sheet, and [design-judgment.md](design-judgment.md) says how the answers are weighed.

## How to answer

- Answer each question Yes, No or N/A. N/A always comes with a reason, for example "desktop only in `Stack and constraints` of `BRIEF.md`" for question 10.
- Questions 1–3 apply to the primary screen only. On the other screens, start at question 4.
- Where `DIRECTION.md` decides an item differently, judge by the direction, not by the default. A direction that keeps its headings small on purpose answers question 5 by its own ratio.
- Give the evidence for every answer: which capture, and where on it, for example "`390/step-03.png`, the price table runs off the right edge".
- When the captures cannot show the answer, answer N/A with the reason "not visible in the captures". The review lists it under `Not verified`.
- Count only the questions you answered Yes or No: "9 Yes of 10 answered, 2 N/A". N/A comes out of the count.
- Under each question, "Yes looks like" and "No looks like" describe the two ends.

## Questions

1. In the first view, can you see or try what the product does without reading a sentence?
   - Yes looks like: the first view shows the product at work, or lets you use it: a booking grid you can tap, a parcel moving along its route.
   - No looks like: a headline, a slogan and a decorative image; you have to read the copy to learn what the product does.
2. Is there exactly one signature move, and can it be described in one sentence?
   - Yes looks like: one moment you remember, and one sentence describes it, the same one as `Signature move` in `DIRECTION.md`.
   - No looks like: no moment you remember, or several moves competing for attention, or a move that takes a paragraph to explain.
3. Does the signature move come from the product's concept? If it would make sense unchanged on another product, the answer is No.
   - Yes looks like: the move acts out the product verb, such as a court booking page where the court fills in as you pick a time.
   - No looks like: an effect that fits any product: floating particles, a glowing gradient, a card that tilts toward the pointer.
4. Are there two or three typefaces, each with its own role (or one typeface whose weights and letter spacing were tuned on purpose), and none left at its default?
   - Yes looks like: display and body faces with clear roles, chosen for this direction, their sizes, weights and spacing set deliberately.
   - No looks like: the framework's default face everywhere at default settings, or four or more faces with no clear role.
5. Is the size contrast between headings and body text as clear as the direction asks? The direction gives the ratio its chosen concept was measured at, after `Measured heading ratio:` under `Type` in `DIRECTION.md`: judge against that. Without a direction, the reference is headings at least 4 times the body size. Either way the heading line height is 1.05 or less unless the direction says otherwise.
   - Yes looks like: the headings stand apart at a glance and the hierarchy reads from across the room.
   - No looks like: headings only a little larger than the body, loose heading lines, every level looking alike.
6. Is there at most one accent color, or, when there are several, is each one a color field that fills a whole section?
   - Yes looks like: one accent marks what matters, or each section owns one full field of color.
   - No looks like: several accents spread over buttons, icons, tags and links on the same screen.
7. Does each section use a different layout from the section before it, and does the row of three cards with an icon, a heading and a line of text appear at most once?
   - Yes looks like: the layout changes from one section to the next, and at most one three-card row on the whole page.
   - No looks like: the same centred stack or card grid repeated down the page, or several three-card rows.
8. Are the numbers, words and interface on screen specific and real?
   - Yes looks like: real names, believable figures and real interface states taken from `Functions and content` in `BRIEF.md`.
   - No looks like: placeholder text, "Feature one", round made-up figures such as "10x faster", or a mock interface with nothing in it.
9. Is the motion within the budget?
   - Yes looks like: motion stays within the level and budget in `DIRECTION.md`, with responses within 400ms and dropdowns at 150–250ms, and the reduced-motion captures show less movement.
   - No looks like: more motion than the level allows, slow responses, the same entrance on every section, or reduced-motion captures that look the same as the others.
   - Reviewer's extra question: is exit motion shorter than entry motion? Answer it on its own line under 9. It is part of the budget in [motion-ux.md](motion-ux.md), so a No here makes question 9 a No.
10. At 390 px wide, is there no sideways overflow, are pinned or staged scenes unpinned or shortened, and is the signature move still there?
    - Yes looks like: the 390 captures fit the width, a pinned scene has become stacked scenes or a progress bar, and the signature move still shows in a smaller form.
    - No looks like: content cut off or scrolling sideways, a pinned scene left as it is on desktop, or the signature move gone on mobile.
11. Are all the required states there (empty, error, loading, disabled), and does each one say why and what to do next?
    - Yes looks like: every state listed under `Required states` in `BRIEF.md` exists, and each names the cause and the next action.
    - No looks like: a missing state, a blank area where content failed to load, or "Something went wrong" with no next step.
12. Is the most frequent action done within one screen, with the largest target, and with no motion or minimal motion?
    - Yes looks like: the main action is on the screen, it is the easiest thing to press, and it responds at once.
    - No looks like: the main action behind a menu or on a second screen, a small target, or a wait for an animation before it responds.

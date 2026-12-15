# Design judgment

How to decide which of several designs is better for this product, and when a default of this skill is followed or left. The rules elsewhere in the skill raise the floor. They do not pick the better design: a screen can meet every one of them and still be ordinary, and a screen that leaves one on purpose can be the right one. Read this file when you compare concepts and when you review.

## Four judgments, kept apart

| Judgment | Question | Answered from |
|---|---|---|
| Defects | Is anything plainly wrong? | The measurements, the critique and the pass check. |
| Fit to purpose | Does it help the visitor do what `Screen purpose` in `BRIEF.md` puts first? | The brief, and trying the screen. |
| Distinctness | Would this look and this move make sense on another product unchanged? | The signature move, the type and the color, held against `Product verb`. |
| Intent | Was each departure from a default decided, and is the decision on record? | "A reason must be on record" below. |

- Never add the four into one score, and never let one stand in for another.
- Fewer defects does not make the better design. In the benchmark named under "Sources", designers kept choosing the professional designers' sites although a rubric that counts defects placed those sites below several models. The sites had mistakes a designer can point at, such as a label too dark to read and a clipped wordmark, and they still did what the brief asked in a way that belonged to the client.
- A clean pattern scan is not a sign of quality. An unfinished page also looks unlike a typical generated page.
- Intent rescues nothing. It decides one thing: whether a departure from a default may stay. A departure that was decided and still works against the purpose of the screen is a problem of fit.

## A reason must be on record

A reason counts only when it was written down when the decision was made, or when it can be seen in the concept the user chose:

- `BRIEF.md`: what the user asked for, the brand's fixed typefaces and colors, `Dislikes`.
- `concept.json` of the chosen concept: `tradeoff`, the note next to each entry in `fonts`, `commonPatterns`.
- `DIRECTION.md` as it was written when the direction was locked: `User's choice`, the accepted cost under `Chosen concept`, the measured heading ratio under `Type`, `Accepted patterns`, `Not doing`.
- `chosen/index.html` itself: the chosen concept measures the same value.

A reason that appears for the first time after the screen was built does not count. In review, never edit `DIRECTION.md` or `direction.json` so that a check passes, and never write a new reason for something the chosen concept did not do. Fix it, or put it to the user as an open point and record the answer in the user's words.

The same finding is judged by its record. Take Inter as the body face:

| What the record shows | Judgment |
|---|---|
| Nothing: the framework's face was left in place. | Not decided. Choose a face. |
| `BRIEF.md` gives Inter as the brand typeface. | Decided. Keep it. |
| `fonts.body` of the chosen concept says a plain face was picked to sit under an expressive display face. | Decided. Keep it, and check that the screen shows that balance. |

## An accepted cost is not a defect

Every concept gives something up, and writes it in `tradeoff.cost`. When the user picks the concept, that cost is part of the direction. A defect is something the build added.

| What the review sees | How it is treated |
|---|---|
| The sign-up button is quiet because the first view is given to trying the product. | Kept, when the cost was on the board the user chose from. |
| After the build, the sign-up button has slipped below the first view. | Defect. Fix it. |
| The heading is 3.2 times the body size because the direction keeps its type quiet. | Kept, when the ratio was measured on the chosen concept and recorded. |
| After the build, body text has lost contrast. | Defect. Fix it. |

The test is where the thing first appeared. On the board the user chose from: it is the direction. In the build: it is a defect.

## Comparing concepts

The distance rule in [concepts.md](../stages/concepts.md) makes sure the concepts differ. This part is about which one to recommend.

- Take one question at a time: which concept serves the purpose of the screen, which has the clearest hierarchy, which is most this brand, which carries the least build risk.
- For each question, name the concept that leads and give a reason the user can check on the board. When two are level, say they are level. When the question cannot be judged from concepts, say so. Both are answers.
- Never count the leads. Three leads out of four is not a recommendation.
- The recommendation follows what `Screen purpose` in `BRIEF.md` puts first. A concept that leads on that question and loses the others can still be the one to recommend.
- Say what would change the recommendation: the condition under which another concept becomes the better pick. The user knows their priorities better than the brief does.
- Build risk alone never removes a concept. A concept that needs an asset or a hard technique says so, and the user decides whether it is worth it.
- Read [design-cases](design-cases/index.md) only after the concepts are drawn and scanned, and only the cases whose conflict is the one between your concepts.

## When to leave a default

The defaults in this skill (headings four times the body size, one accent color, one signature move, a new layout for each section) each stand for something: a clear hierarchy, a clear emphasis, a memory, a rhythm. Leave a default when another way reaches the same thing better for this brief, and put the decision on record when it is made.

- A large heading is one way to a clear hierarchy. A quiet heading over a strong picture is another. The default ratio of 4 is the reference before a direction exists. After the user has chosen, the ratio is the chosen concept's own.
- On a screen people come back to every day, the first thing on screen is what they came to do. A signature move and a tall heading belong to pages seen once.
- When the client's work or the product itself is the best picture, the heading may be a plain fact.

## Sources

The four judgments and the comparison rules were shaped by reading the Frontier Design Benchmark by Contra Labs and BenchFlow (https://contralabs.com/frontierdesign/), read on 2026-12-15: its method, its rubric page, its research post and twelve published tasks. Its figures differ between its own pages and change with each round, so no figure from it is a rule here. The wording of this file and of [critique-rubric.md](critique-rubric.md) is this skill's own.

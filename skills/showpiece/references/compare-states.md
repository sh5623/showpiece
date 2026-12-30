# Review the same moment across designs

Use this before showing a choice. The question is whether each direction makes a real decision easier. The opening view often misses the moment that separates a good product from a polished mockup.

## Find the strongest counterexample

Choose the strongest **relevant** page or supplied screenshot you inspected. Note the visitor's question, the point in the task and what is visible at each width. A homepage may teach scale and framing. It cannot show what a checkout does. Mark anything you could not check. With no reference, compare against the current screen or the clearest alternative in this job.

- Ask what the reference does better than the weakest concept. Be precise enough to check the next version. “I can see the object in use and at rest together” can guide a revision. “Feels premium” cannot.
- Identify one thing your own product can show that the reference cannot. Work from its content, materials, people or consequences. Prove it in a state someone can actually reach.
- Take away the gallery's photography in your mind. If the composition loses its reason to exist, choose another principle or design around material the project has. A diagram can show a mechanism or capacity. It cannot establish the real finish or fit of a product.
- Give each direction its own reading order. Start one from the object and another from the user's task when that helps. On a phone, decide which detail needs a new crop, which comparison needs to stay simultaneous and where the result belongs. Preserve the trade-off without losing the decision.

## Make a private comparison

After the opening preview, run this for trusted local concepts with synthetic data. Review the pages and [behavior plan](behavior.md) first. It executes the same plan on **each** page. The runner uses Chromium, offline, at 1440 × 900 and 390 × 844. Use self-contained fixtures. No plan produces only opening captures.

```bash
node "<skill dir>/scripts/proof.mjs" "<job dir>"
```

Open the printed HTML path. A fresh folder under `captures/proof/` holds the report, JSON and viewport PNGs. Each scenario starts fresh. Consecutive checks share a frame. Use the first failing step to diagnose a mismatch. A blank slot after a failure means that step was never reached. Click an image to inspect it at full size.

Choose **Compare a local image** to place a permitted PNG, JPEG or WebP beside the candidates. Match the width and task yourself. Replace the reference when switching sizes. It stays in the tab and clears on reload. Do not distribute third-party material. The local captures can contain sample inputs and observed text. Keep them private and out of the portable board.

| Exit | Meaning |
|---|---|
| 0 | Captured. Inspect the images and any cues. |
| 1 | At least one scenario result differed. |
| 2 | Incorrect usage. |
| 3 | Playwright or Chromium missing. |
| 4 | At least one check could not run, or the job is invalid. Inspect any partial report. |

Cues look for narrow targets, clipped controls, covered centers, horizontal overflow and expected ID or data targets outside the viewport. A compact link, deliberate scroll or overlay can be appropriate. The checks cannot judge art direction, text over photographs, full accessibility or the quality of a transition. Inspect those directly. Without a browser, follow the same comparisons manually when possible and name the gaps.

## Make the weakest direction earn its place

1. **Opening.** At thumbnail size, name the focal subject and the second thing you notice. At full size, verify the actual product, action and decision facts. Remove any ornamental text competing with the task.
2. **Consequence.** Compare the states side by side at each width. A changed price, recipient or route should be visible from the control that changed it. For an unavailable combination, name the combination and offer a valid alternative without silently choosing it.
3. **Recovery.** Try the reversal and a different choice. Keep the previous commitment identifiable until undone. Check focus, the narrow layout and the longest plausible label. A status that appears underneath a fixed bar or outside the current view needs attention even if the text check matched.
4. **Revision.** Fix the biggest concrete loss and rerun. In the existing comparison reasons, cite a visible improvement and any remaining advantage of another direction. Withhold a direction that still fails a required task. Never change the plan to favor a concept. A comparison creates no approval, baseline or implementation result.

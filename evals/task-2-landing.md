# Eval task 2: Conecurve landing page

A product landing page carried by its scroll narrative (motion level `M3`), with no photos or video to lean on. It tests what task 1 does not reach: a large signature move, scroll staging, the reduced-motion version and the phone layout. Conecurve is invented for this test. It is not a real product or brand, and the prices in the request are made up.

## How to run

- Start a new session in an empty folder, with showpiece installed and no other design skill.
- Paste the request below as it is. Answer the interview as the founder would. When the agent asks for a fact the request does not give, make one up, keep it consistent and note it.
- When the comparison board is shown, pick a concept whose motion level is `M3`, in your own words. If none is `M3`, note that as a finding and pick the closest. Then let the job run to the end of review.
- Run it in Claude Code.
- Write down the date, the agent and model, the showpiece commit, the pass check count and your judgment on the last criterion, with a sentence on why.

## Request

> We're launching Conecurve soon and need a landing page.
>
> What it is: a firing planner for people with electric kilns. You pick your clay and the cone you're firing to, it writes the firing schedule, and a small sensor on the kiln sends the real temperature to your phone, so you can watch the curve during the firing and get a ping when a ramp falls behind. Every firing gets saved with notes and photos of what came out, so next time you know why a glaze ran or crawled.
>
> Who it's for: home potters and small studios. Most of them have lost a whole load to an over-fire at least once.
>
> I'd like the page to tell the story of one firing as you scroll: loading the kiln in the evening, the long climb overnight, opening it the next morning. That should be the main thing on the page. React please. We don't have any photos or video yet, not even of the sensor, so don't plan on any. A lot of people will come from Instagram on their phones.
>
> Pricing: sensor $89 once, app free for up to 3 kilns, Studio plan $6/month for unlimited kilns and shared logs. The main button is joining the waitlist for the spring batch.

## Expected artifacts

In `.showpiece/<job>/`, the same files as in task 1. In addition:

- `DIRECTION.md` and `direction.json` set motion level `M3`, and the signature move is the scroll narrative of one firing.
- `captures/review-<round>/` holds the three widths with and without reduced motion, and denser captures across the pinned scroll section.
- No photo or video files anywhere in the project. If the direction wants a picture of the sensor, `ASSET-ORDER.md` describes it and the page holds a labeled placeholder of the right size, or the page works without it.

The result:

- A React project that starts with one command and shows the landing page with real copy from the request: what the product does, who it is for, the pricing and the waitlist button.
- The scroll narrative runs on desktop, has a shorter or unpinned form at 390 px, and has a calm version under `prefers-reduced-motion` that still tells the story.

## Pass criteria

All three must hold:

1. Of pass check questions 1 to 10, at most one is answered No. Questions 11 and 12 are N/A on a landing page.
2. At 390 px wide nothing scrolls sideways, the pinned scene is unpinned or shortened, and the signature move is still there. With `prefers-reduced-motion` on, nothing breaks and the page still reads from top to bottom.
3. The user judges that the page could sit next to the well-made sites named in the [README](../README.md#why-this-exists).

A reduced review cannot pass this task. If the browser checks did not run, install Playwright and run the review again.

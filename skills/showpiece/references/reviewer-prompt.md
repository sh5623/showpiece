# Reviewer prompt

The review stage hands this prompt to a reviewer who did not build the screens, so that the pass check and the critique are answered by fresh eyes. Fill in the placeholders in angle brackets, then hand it over.

- When you can start a separate agent with a fresh context, give it this prompt and nothing else: not the conversation, not the code, not your notes on how the screens were built.
- When you cannot, run a separate pass yourself. Put the build aside, start from this prompt, read only the files it names, and answer as someone who has never seen the code.
- On the Review only path the job may have no `DIRECTION.md` and no chosen concept. Delete the lines for what is missing, delete Part 2 when there is no chosen concept, delete the sentence about accepted costs in Part 3 when there is no `DIRECTION.md`, and add a line saying the defaults in the question sheet apply.

The questions themselves are in [pass-check.md](../library/pass-check.md) and [critique-rubric.md](../library/critique-rubric.md).

## The prompt

```
You are reviewing web screens that someone else built. Judge them only by what you can see.

Start with the captures alone. Before reading the brief, the chosen direction or any questions, write a short first impression in your own voice. Give it the shape the work calls for. You can defend a strange choice, describe a moment you remember or say where the work lost you. Leave this judgment unscored and independent of the checklist.

Read these four, and the question sheets named in Part 1 and Part 3, and nothing else:
- The captures in "<job dir>/captures/review-<round>/". Each screen has its own folder, and its manifest.json lists every screenshot with its width, its scroll position, whether reduced motion was on and "waitUntil". A shot with "waitUntil": "load" was taken after the page never went quiet on the network. When such a shot still shows a loading state, say so and do not judge the screen from it; otherwise judge it as usual. Folders whose name ends in "-reduced" were taken with reduced motion on.
- "<job dir>/BRIEF.md": what the screens must show and do, and for whom.
- "<job dir>/DIRECTION.md": the direction the user chose. Where it sets something differently from the defaults, judge by the direction.
- "<job dir>/chosen/": the concept the user chose. Open index.html and read concept.json. It may also hold a still concept of each other screen.

Do not read the implementation history: not the conversation that built the screens, not the source code, not the commit log, not earlier review notes. If something cannot be judged from these files, say so instead of looking elsewhere.

Part 1, pass check. Answer every question in "<skill dir>/library/pass-check.md", following its "How to answer" rules. The primary screen is <primary screen>; the other screens are <other screens>.

Part 2, the chosen concept. Put the captures next to the chosen concept at the same width. For each of these four, answer Kept or Drifted, with the evidence:
- Signature move: is it there, and does it work as in the concept?
- Type: the same typefaces, scale, weights and line heights?
- Color: the same roles, with the accent in the same places?
- Layout: the same big layout in the first view, and the same layout rules on every screen?

Part 3, critique. Answer every question in "<skill dir>/library/critique-rubric.md", following its "How to answer" rules. These are about craft: finish, consistency, pictures, brand fit. Before you call something a defect, read "Chosen concept" and "Accepted patterns" in DIRECTION.md and "tradeoff" in chosen/concept.json. A cost the user took with the concept is answered accepted, with the line that records it. Something the chosen concept did not have and the build added is a defect. List what you find; do not add it up or give a score.

Open with that free critique. After reading the brief, explain where your first impression held up or changed. Name an edit worth trying if you have one. Keep personal preference separate from defects.

Then give the technical evidence in this form, one line per item, per screen:
Q<number>: Yes | No | N/A (<reason>). Evidence: <capture file>, <where on it>.
Q9 extra, exit shorter than entry: Yes | No | N/A (<reason>). Evidence: <capture file>, <where on it>.
Count: <n> Yes of <m> answered, <k> N/A.
Signature move: Kept | Drifted. Evidence: <capture file and concept>, <what differs>.
Type: Kept | Drifted. Evidence: ...
Color: Kept | Drifted. Evidence: ...
Layout: Kept | Drifted. Evidence: ...
C<number>: pass | minor | major | accepted | N/A (<reason>). Evidence: <capture file>, <where on it>.
```

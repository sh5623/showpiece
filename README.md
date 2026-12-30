# showpiece

**Pick before it’s built.** Give Claude Code or Codex one brief. Try two or three working designs, borrow the type or colors you like, and decide what your agent builds.

[**Try the live demo →**](https://seungho-apps.vercel.app/showpiece) · [Five briefs, ten designs](#five-briefs-ten-designs) · [Install](#install) · [한국어](README.ko.md)

```bash
npx skills add sh5623/showpiece
```

[![Two working layouts for the Switch sling, shown side by side on the live demo.](docs/images/try-showpiece.png)](https://seungho-apps.vercel.app/showpiece)

## Try it without installing

[Open the comparison](https://seungho-apps.vercel.app/showpiece). No sign-in or software setup required.

1. Click **Try the demo**. The same 5 L bag sells out in both designs. Switch to Clay in one and watch the other follow.
2. **Pick B** and take A’s typography and colors. The bag stays selected while the design changes.
3. Click **Use this pick**. Copy a starter prompt for **My project** or **Demo shop**. Your choice shapes the prompt. Nothing is sent automatically.

## Install

Run the command at the top in your project folder and select your agent. To target one directly, choose one line.

```bash
npx skills add sh5623/showpiece -a claude-code
npx skills add sh5623/showpiece -a codex
```

### Your first prompt

Paste this in a fresh chat. In Codex you can also invoke `$showpiece`.

```text
Use showpiece on the main screen of this project.
Show me two working designs that preserve the most important task.
Let me try both and choose before you build.
```

Expect a comparison board in `.showpiece/<job>/concepts/index.html`. Open it, try the controls and tell your agent what to keep. A board click alone never authorizes a build.

[Claude Code setup](skills/showpiece/references/agents/claude-code.md) · [Codex setup](skills/showpiece/references/agents/codex.md) · [Personalize the prompt](https://seungho-apps.vercel.app/showpiece#install)

<details>
<summary>Claude Code plugin installation and updates</summary>

In Claude Code, run these commands in order.

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

Already installed from this marketplace? Update in your terminal and restart Claude Code.

```bash
claude plugin marketplace update showpiece
claude plugin update showpiece@showpiece
```

</details>

## Five briefs, ten designs

<p>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/stay.html"><img src="docs/images/showcase-stay.png" width="49%" alt="A two-night stay at Nagi on a mountain lake"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/chair.html"><img src="docs/images/showcase-chair.png" width="49%" alt="A close view of a tangerine lounge chair"></a>
<br>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/run.html"><img src="docs/images/showcase-run.png" width="32%" alt="An athlete racing across the Nightshift course selector"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/pulse.html"><img src="docs/images/showcase-pulse.png" width="32%" alt="API traffic on a rotating globe"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/press.html"><img src="docs/images/showcase-press.png" width="32%" alt="A print made with generative lines"></a>
</p>

[Browse desktop and phone views](https://seungho-apps.vercel.app/showpiece#offline) · [Download all five boards and briefs](https://raw.githubusercontent.com/sh5623/Vibe_app/main/public/showpiece-assets/showcase/showpiece-gallery.zip)

Each preview above opens two interactive directions for one fictional product. Each board is one self-contained HTML file with live mixing. The hotel, furniture and race briefs used AI-generated photographs supplied separately. All interactions use sample data.

| Open a board | What to try | Brief |
|---|---|---|
| [Nagi · Hotel](https://seungho-apps.vercel.app/showpiece-assets/showcase/stay.html) | Compare a lake view with a booking ledger. Try the fully booked weekend and save another. | [Stay](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/stay.txt) |
| [Foldform Chord · Furniture](https://seungho-apps.vercel.app/showpiece-assets/showcase/chair.html) | Zoom into the velvet or read a side elevation. Add two chairs with a single delivery fee. | [Shop](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/chair.txt) |
| [Nightshift · Race](https://seungho-apps.vercel.app/showpiece-assets/showcase/run.html) | Pick a Seoul course, find the full 10K and make a sample 21K bib. In Korean. | [Race](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/run.txt) |
| [Pulse · API monitoring](https://seungho-apps.vercel.app/showpiece-assets/showcase/pulse.html) | Follow a slow route on the globe or in a latency table. Inspect the incident and return. | [Monitor](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/pulse.txt) |
| [Overtone Studio · Print studio](https://seungho-apps.vercel.app/showpiece-assets/showcase/press.html) | Change ink and line density, pin a print, then bring it back. | [Create](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/press.txt) |

## Both say “Sold out.” Only one blocks the purchase.

A rebuild can leave the buy button enabled for an unavailable size. [See the two reports](https://seungho-apps.vercel.app/showpiece#replay). Step 7 catches the difference on desktop and phone.

1. **Brief and scout.** Identify the task, constraints and references. When access is limited, record what was actually available.
2. **Concepts.** Compare designs at the same moment, get a first impression before the checklist, then approve a direction. On supported boards, **Save HTML** exports the design in its initial state. **Copy reply** includes the mix your agent can reproduce.
3. **Build and review.** Record the confirmed page against the written scenarios, implement it in your stack and replay the same steps. Missing evidence stays unverified. Review typography, layout and uncovered behavior separately.

[Mixing](skills/showpiece/references/live-mix.md) · [Private comparisons](skills/showpiece/references/compare-states.md) · [Art direction](skills/showpiece/references/art-direction.md) · [Replay](skills/showpiece/references/behavior.md)

<details>
<summary>Reproduce the comparison from a clone</summary>

With Node 20+, Playwright and Chromium installed, run this from the repository root.

```bash
node scripts/demo-replay.mjs
```

The command uses a temporary folder. Open **Compare states**, choose **390 px** and try **Step 5** for the sold-out choice or **Step 13** for the receipt. The working and deliberately broken builds use separate local reports.

[Example plan](examples/sling/behavior.json) · [Three Conelark designs](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html) · [Blind evaluation protocol](evals/blind/README.md) · [Earlier offline exercises](https://github.com/sh5623/showpiece/releases/download/v0.2.0/showpiece-offline-boards.zip)

</details>

<details>
<summary>See the workflow, comparison board and device captures</summary>

![From brief and scout to the human decision, build and review](docs/images/flow.svg)

[![Compare three ways to display the same kiln firing in Conelark](docs/images/concept-board.png)](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html)

![The first Conelark concept captured at 1440, 768 and 390 pixels](docs/images/review-captures.png)

</details>

## Requirements and scope

- **Node 20+** for the scripts. A downloaded showcase board needs only a browser.
- **Playwright and Chromium** for browser checks and a planned replay. Run `npm i -D playwright && npx playwright install chromium` in a project that needs them. The agent asks before installing anything.
- **Web access** helps find references. Supplied screenshots, local examples or the brief can guide offline work. Linked fonts in the Conelark demo need a connection.
- showpiece does not generate images, video or 3D models. It uses materials you supply and identifies missing assets. It targets web interfaces. Native apps, back ends, sign-in and payments are outside the skill.
- **Claude Code and Codex** are the primary targets. Other agents that support `SKILL.md` can copy [the skill directory](skills/showpiece/). Cursor and Gemini CLI have not been verified end to end.

Jobs live under `.showpiece/<job>/`. Review the embedded HTML and notes for sensitive content before sharing a board. Keep reference captures and private comparison reports local. Only use trusted sample data for replay.

## License

[MIT](LICENSE). Check the license of any assets and fonts you add. [Skill instructions](skills/showpiece/SKILL.md) · [Releases](https://github.com/sh5623/showpiece/releases) · [Project site](https://seungho-apps.vercel.app/showpiece)

# Preserve the approved behavior

For an interactive brief, translate the important user-visible outcomes into a short job-level `behavior.json` before presenting the designs. Use the same targets in every concept and the implementation. Never use real accounts, PII, production links, payments or destructive actions. Use a local test fixture with synthetic data, and review the plan and page before running them.

A check should distinguish a plausible broken implementation from the approved one. Include a blocked or unavailable choice and a way back when the task calls for them. Use only actions the user asked for. Static jobs and legacy jobs without a plan remain compatible. Explicitly report uncovered behaviors.

```json
{
  "version": 1,
  "scenarios": [
    {
      "name": "An unavailable option cannot be added",
      "steps": [
        { "click": "[data-option=\"large\"]" },
        { "expect": "#stock", "text": "Sold out" },
        { "expect": "[data-action=\"add\"]", "disabled": true },
        { "click": "[data-option=\"small\"]" },
        { "expect": "[data-action=\"add\"]", "disabled": false }
      ]
    }
  ]
}
```

## Steps

A target is a simple `#id`, a `[data-name]`, a `[data-name="value"]` or an exact accessible role and name such as `{"role":"button","name":"Next"}`. Prefer a stable data attribute for changing or translated text. Each target must resolve to one visible element, except for an explicit hidden check.

- Actions are `{"click":target}`, `{"fill":target,"value":"sample"}`, `{"select":target,"value":"option-value"}` and `{"press":target,"key":"Enter"}`. Keys are Enter, Space, Tab, Escape, Home, End and the four Arrow keys.
- Assertions are `{"expect":target,"text":"..." }` or use one of `contains`, `value`, `disabled` (boolean), `checked` (boolean), `visible` (true), `hidden` (true) and `attribute` (an object with `name` and `value` for a data or ARIA attribute). Text collapses whitespace. Use explicit values for prices and option labels.
- For `disabled`, target a native form control. Setting `aria-disabled` alone cannot stop a click. Check the resulting state too. A `hidden` check requires exactly one existing element with a stable ID or data attribute. A missing target never counts as hidden.
- Every named scenario performs an action and ends with an assertion. Up to 30 unique scenarios, 60 steps each. Each starts from a new browser context. Do not include scripts, secrets, URLs or arbitrary selectors.

## Record before coding

After the user confirms, run against the chosen HTML. Store the plan, chosen source and baseline together. Recording checks the written expectations in Chromium at 1440×900 and 390×844 with reduced motion. It does not capture keystrokes from the board.

```bash
node "<skill dir>/scripts/behavior.mjs" record "<job dir>"
```

Only a complete match creates `behavior.lock.json`. The build gate checks the plan and chosen source against that record. Do not replace a baseline after a failure. If approved requirements change, preserve the old job and make a new selection. If the browser is unavailable, report what is blocked and offer the user the normal installation step.

## Replay after implementation

```bash
node "<skill dir>/scripts/behavior.mjs" verify "<job dir>" --url "http://127.0.0.1:5173/demo"
```

Run against the current local implementation, never a copy of the approved file or one of the concepts. Exact copies cannot serve as independent evidence. Use a loopback server or a standalone file URL, without credentials, query strings or fragments. Local files must be self-contained. The server path allows same-origin GET and HEAD only. Redirects, external requests and WebSockets are blocked. Use a local preview build with live reload off. These constraints do not make untrusted applications safe.

Consecutive expectations must hold together across two samples. Include an explicit settled state for slower work. A successful replay is evidence for the named checks at those moments. It cannot establish visual fidelity, detect later changes or prove that two implementations were independently authored.

Read the JSON and HTML reports under the job's `captures/behavior/`. Keep those reports private. They may contain observed text. A check describes this run only. Repeat after changes, including any change to assets, scripts or the test fixture.

| Exit | Meaning |
|---|---|
| 0 | `recorded` for the approved reference, or `preserved` for the implementation. Only the latter is a successful replay. |
| 1 | `different`. At least one observed result disagrees. Read every scenario, including any unverified ones. |
| 2 | Command usage error. |
| 3 | Missing Playwright or browser. Report the gap. |
| 4 | `unverified`. Missing or stale evidence, invalid plan, blocked resource, ambiguous target, page error or an incomplete run. |

Fix the implementation or test environment, then replay. Never weaken an assertion to clear a failure. Keep visual fidelity, accessibility, animation and uncovered states in the regular review.

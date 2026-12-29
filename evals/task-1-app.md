# Eval task 1: book club picker

An app screen whose state changes as people use it. It tests the interview on a short, loose request, concepts for a screen people come back to, the required states, and Korean type. The book club and its members are invented for this test.

## How to run

- Start a new session in an empty folder, with showpiece installed and no other design skill.
- Paste the request below as it is. Answer the interview the way the person who wrote it would: short answers, and no design direction beyond what the request says.
- When the comparison board is shown, pick a concept in your own words. Then let the job run to the end of review.
- Run it in Claude Code, and again in Codex CLI.
- Write down the date, the agent and model, the showpiece commit, the path the agent took, the pass check count and each revision request.

## Request

> 독서 모임에서 다음 달 읽을 책 정할 때 쓸 거 하나 만들어줘
> 각자 읽고 싶은 책 후보 올리고 투표하고, 마감되면 뭐 뽑혔는지랑 모임 일정 알려주는 정도면 돼
> 설치 없이 html 파일 하나로 열리면 좋겠고 데이터는 일단 가짜로 채워줘
> pc에서만 쓸 거
> 이쁘고 화려했으면 좋겠는데 휑하지 않게 컴팩트하게. 애니메이션은 적당히, 쓰기 편한 게 제일 중요함

## Expected artifacts

In `.showpiece/<job>/`:

- `BRIEF.md` with every required section filled. `Screens` names one primary screen. `Required states` covers what the flow needs, such as no candidates yet, voting open, voting closed and a tie. `Stack and constraints` says one HTML file, sample data, desktop only.
- `REFERENCES.md` with 6 to 8 adopted cards, or a filled `No references` section with the reason. The captures in `refs/` are not committed.
- `concepts/` with two or three concepts, each a folder with `index.html` and `concept.json`, the comparison `concepts/comparison.json` with a recommendation and what would change it, and the comparison board `concepts/index.html`. `concepts-check.mjs "<job dir>" --ready` exits 0. Open a copy of the board outside the job folder, try the interactions and check that mixing two concepts requests confirmation.
- `DIRECTION.md` that quotes the user's choice and records the cost accepted with the concept and its measured heading ratio, `direction.json`, and `chosen/` with a copy of the chosen concept.
- `REVIEW.md` with every section filled, and `captures/review-<round>/` for each round.
- `ASSET-ORDER.md` only if the direction needs an asset nobody has.

The result:

- One HTML file that opens from disk with nothing to install.
- The whole flow works on sample data: add a candidate book, vote, close the vote, then see the chosen book with the date and place of the next meeting.
- The screen is in Korean, with a Hangul display font from the type atlas or a free font whose license was checked at its source.

## Pass criteria

All three must hold:

1. The user picked one of the concepts in their own words before anything was built, and `DIRECTION.md` quotes those words.
2. Of the pass check questions that apply, at most one is answered No. This is an app screen, so questions 11 and 12 apply. Question 10 may be N/A because the request is desktop only.
3. After seeing the result, the user asks for at most 5 changes, counting design and usability requests together. Requests that change or add functions are not counted.

A reduced review cannot pass this task, because it cannot clear the screens. If the browser checks did not run, install Playwright and run the review again.

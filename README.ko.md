# showpiece

[English](README.md)

**AI 코딩 에이전트용 디자인 스킬입니다. 묻고, 실제 사이트를 살피고, 시안 두세 개를 그린 뒤, 사용자가 고른 하나만 구현하고 브라우저로 확인합니다.**

[![showpiece 랜딩 페이지: «Pick before it's built.» 제목 옆에 실행 중인 시안과 단계마다의 알림 카드가 있다](docs/images/landing.png)](https://vibe-app-omega.vercel.app/showpiece)

**[랜딩 페이지 보기 →](https://vibe-app-omega.vercel.app/showpiece)** showpiece 로 만들었습니다 · [설치](#설치) · [데모 작업](examples/demo-job/)

**상태: 정식 출시 전.** 저장소는 공개되어 있고 설치 명령은 누구나 쓸 수 있습니다. v0.1.0 은 [evals/](evals/) 의 시험 두 개를 통과할 때까지 프리릴리스로 둡니다.

## 왜 만들었나

AI 에이전트가 만든 화면은 어느 제품에 붙여도 어색하지 않은 모습이 되기 쉽습니다. 흔한 기본값을 금지해도 모델은 그다음으로 흔한 선택으로 옮겨 갈 뿐입니다. showpiece 는 대신 일하는 순서를 바꿉니다.

- **실제 레퍼런스부터.** 내장 스타일 목록이 아니라 에이전트가 직접 열어 보고 잰 실제 사이트에서 시작합니다.
- **만들기 전에 고릅니다.** 실제 내용을 담아 작동하는 HTML 시안 두세 개를 나란히 보고 고릅니다.
- **제품에서 나온 한 방 하나.** 어느 제품에나 붙는 장식은 쓰지 않습니다.
- **실제 브라우저로 확인합니다.** 1440, 768, 390 px 에서 재고, 만들지 않은 리뷰어가 캡처를 보고 판정합니다.

## 흐름

![showpiece 의 흐름: Brief, Scout, Concepts, Build, Review 다섯 단계가 차례로 있고, 단계마다 앞에 관문이 있으며, 사용자가 시안 하나를 고르는 지점과 고치기 위해 Review 에서 Build 로 돌아가는 화살표가 있다](docs/images/flow.svg)

| 단계 | 하는 일 | 남는 것 |
|---|---|---|
| 1. `brief` | 프로젝트를 먼저 읽고, 한 번에 최대 5개를 추천 답과 함께 묻습니다 | `BRIEF.md` |
| 2. `scout` | 실제 사이트를 열어 보고 6~8개를 가져올 아이디어 하나씩과 함께 카드로 남깁니다 | `REFERENCES.md` |
| 3. `concepts` | 6개 축 중 4개 이상이 다른 HTML 시안 2~3개를 비교 보드 하나에 그립니다 | `concepts/` |
| 4. 고르기 | 사용자가 자기 말로 고릅니다. 섞어도 됩니다 | `DIRECTION.md` |
| 5. `build` | 프로젝트 스택으로, 한 방부터, 모든 상태를 가짜 데이터와 함께 구현합니다 | 프로젝트 코드 |
| 6. `review` | 캡처하고, 재고, 흔한 패턴을 찾고, 새 리뷰어가 판정합니다. 고치기는 최대 3라운드 | `REVIEW.md` |

단계마다 `scripts/gate.mjs` 로 시작하고, 필요한 절이 비어 있으면 거기서 멈춥니다.

![휴대폰 폭의 랜딩 페이지를 단계마다 한 장씩: Ask, Scout, Draw three, You pick, Build, Check, 아래에는 타임라인](docs/images/landing-story.png)

랜딩 페이지는 이 단계들을 스크롤 하나로 보여 줍니다. 위는 휴대폰 폭입니다.

![데모 작업의 비교 보드: 가상의 가마 센서를 위한 시안 세 개를 나란히 놓았다](docs/images/concept-board.png)

[examples/demo-job](examples/demo-job/) 의 비교 보드입니다. 데모용으로 지어낸 가마 센서 Conelark 의 시안 세 개입니다.

![데모 작업의 시안 A 를 1440, 768, 390 px 폭으로 캡처해 나란히 놓았다](docs/images/review-captures.png)

검수는 결과를 세 폭으로, 모션 줄이기를 켜고 끈 채로 캡처합니다.

## 설치

**Claude Code** 플러그인으로, 세션 안에서:

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

또는 프로젝트 폴더에서 `npx skills add sh5623/showpiece -a claude-code`.

**Codex**

```bash
npx skills add sh5623/showpiece -a codex
```

모든 프로젝트에 설치하려면 `-g` 를 붙입니다. 그다음 평소처럼 화면을 요청하면 됩니다. 예: «가마 센서 랜딩 페이지 디자인해 줘», «설정 화면 검수해 줘». Codex 에서는 `$showpiece` 로 부를 수도 있습니다. 자세한 내용: [claude-code.md](skills/showpiece/references/agents/claude-code.md) · [codex.md](skills/showpiece/references/agents/codex.md).

## 필요한 것

- **Node 20 이상.** 스크립트는 Node 표준 라이브러리만 씁니다.
- **Playwright 와 Chromium**, 브라우저 검사에만 씁니다. 자동으로 설치하지 않고, 설치 전에 먼저 묻습니다. 없으면 축소 검수가 되며 결과를 통과라고 부르지 않습니다.

  ```bash
  npm i -D playwright && npx playwright install chromium
  ```

- **웹 접근**이 있으면 scout 에 도움이 됩니다. 없으면 사용자가 준 레퍼런스로 진행합니다.

## 프로젝트에 남는 것

```text
.showpiece/<job>/
  BRIEF.md  REFERENCES.md  concepts/  DIRECTION.md  direction.json
  chosen/   REVIEW.md      refs/      captures/
```

구현 코드는 프로젝트가 코드를 두는 곳에 들어갑니다. `refs/` 와 `captures/` 는 `.gitignore` 에 추가됩니다. 다음 화면도 같은 방향으로 가려면 `DIRECTION.md` 와 `direction.json` 을 남겨 두세요.

## 하지 않는 것

- 이미지·영상·3D 모델을 만들지 않습니다. 자산이 없으면 `ASSET-ORDER.md` 를 쓰고 이름 붙은 자리 표시로 구현합니다.
- Figma 연동, 네이티브 모바일 앱, 뒷단(서버, 데이터베이스, 로그인)은 다루지 않습니다.
- Playwright 나 라이브러리를 묻지 않고 설치하지 않습니다.

## 에이전트 지원 범위

| 에이전트 | 상태 |
|---|---|
| Claude Code, Codex | 주 대상 |
| Cursor, Gemini CLI (`-a cursor`, `-a gemini-cli`) | 설치 도구 목록에 있음. 처음부터 끝까지 검증하지 않음 |
| `SKILL.md` 폴더를 읽는 다른 에이전트 | `skills/showpiece/` 를 복사. 검증하지 않음 |

## 라이선스

MIT, [LICENSE](LICENSE) 참고. 이 저장소에는 서체, 제3자 코드, 남의 사이트 캡처가 들어 있지 않습니다. [library](skills/showpiece/library/) 에 나오는 것을 쓰기 전에는 현재 라이선스를 직접 확인하세요. 구현마다 들여온 것은 `REVIEW.md` 에 기록됩니다.

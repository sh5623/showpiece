# showpiece

[English](README.md)

**시안을 고르고 실시간으로 조합하세요. 구현 후에는 같은 동작을 다시 확인하세요.** Claude Code나 Codex가 같은 요구사항으로 작동하는 웹 시안 두세 개를 만듭니다. 직접 써 보고 방향을 정하면, 승인한 시나리오를 구현 화면에서 다시 실행합니다.

[**실시간 조합 체험**](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html) · [HTML 다운로드](https://github.com/sh5623/showpiece/releases/download/v0.2.0/shop.html) · [설치](#설치) · [프로젝트 사이트](https://seungho-apps.vercel.app/showpiece) · [평가 과제](evals/)

[![B에 A의 글꼴과 색상을 적용해도 5 L Lake의 $86 가격과 품절 상태가 유지된 모습](docs/images/live-mix.png)](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html)

## 실시간 조합과 동작 검증

[**v0.2.0의 새 기능**](https://github.com/sh5623/showpiece/releases/tag/v0.2.0) · [가방 쇼핑 보드](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html)를 브라우저에서 열거나 HTML 파일로 저장하세요. 내려받으면 서버나 에이전트 없이 오프라인에서도 작동합니다. [소스 보기](examples/sling/concepts/index.html)

1. **B**에서 지퍼를 클릭하거나 Enter 또는 스페이스 키로 열어 보세요. **5 L**를 고르면 카메라가 들어갑니다. **Lake**를 선택하면 **$86**과 **Sold out**이 표시되고, 재고가 있는 색으로 바꿀 수 있습니다.
2. **Pick B**를 누르고 글꼴과 색상에 각각 **A**를 골라 보세요. **Original**로 원안과 비교하거나 **Mobile**로 바꿔도 선택한 상품 상태는 그대로입니다.
3. **Save HTML**로 저장한 디자인은 초기 상태에서 열립니다. **Copy reply**에는 에이전트가 똑같이 조합할 수 있는 선택 정보가 담깁니다. 구현 전에 조합 결과를 확인하세요.

[정상 구현과 결함이 있는 구현을 비교해 보세요.](https://seungho-apps.vercel.app/showpiece#replay) 두 화면 모두 품절이라고 표시하지만 한쪽은 담기 버튼이 여전히 활성화돼 있습니다. Playwright와 Chromium이 설치되어 있다면 저장소 루트에서 아래 명령으로 재현할 수 있습니다. 임시 폴더에 예제 선택안을 기록하고 별도로 만든 구현과 일부러 결함을 심은 사본을 차례로 검사합니다. 출력된 보고서를 열면 어느 단계에서 동작이 달라졌는지 볼 수 있습니다.

```bash
node scripts/demo-replay.mjs
```

[조합 가능한 시안 만들기](skills/showpiece/references/live-mix.md) · [검증할 동작 정하기](skills/showpiece/references/behavior.md) · [동작 명세 예시](examples/sling/behavior.json)

출력된 **Compare states** 링크에서 **390 px**와 **Step 5**를 고르세요. 어느 쪽에서 품절 조건과 다른 색으로 바꾸는 방법을 쉽게 찾을 수 있나요? **Step 13**에서는 담은 상품과 취소 버튼을 확인하세요. 내 기기의 레퍼런스 이미지도 나란히 볼 수 있습니다. 그 이미지는 탭을 닫으면 사라집니다.

내 프로젝트에서도 샘플 데이터를 넣은 독립 시안으로 [비공개 비교 화면](skills/showpiece/references/compare-states.md)을 만들 수 있습니다. 캡처는 공유용 보드와 별도로 저장합니다.

시안에서 지정한 글꼴과 색상만 실시간으로 바꿀 수 있습니다. 기존 보드에서는 조합을 글로 요청할 수 있습니다. 동작 검증은 신뢰할 수 있는 로컬 테스트 화면에서 명세에 적은 시나리오를 두 가지 너비로 확인합니다. 근거가 부족한 항목은 미확인으로 남깁니다.

### 무엇이 기억에 남을까요?

[영화제 시안 ‘막간’](https://seungho-apps.vercel.app/showpiece-assets/demo/intermission.html)에서 **구름 우편국**과 **스텝**을 담으면 두 영화 사이의 **5분**이 포스터의 주인공이 됩니다. **강이 잠든 뒤**를 추가하면 어떤 영화와 몇 분씩 겹치는지 볼 수 있습니다. 가방의 지퍼와 영화 사이의 시간처럼 제품이 가진 특징에서 출발하는 [디자인 비평 방법](skills/showpiece/references/art-direction.md)도 함께 살펴보세요.

## Conelark 데모 체험

[![같은 가마의 온도 변화를 보여 주는 세 시안](docs/images/concept-board.png)](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html)

[브라우저에서 바로 체험](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html)하거나 [HTML 파일 하나를 내려받아](https://github.com/sh5623/showpiece/releases/latest/download/showpiece.html) 열어 보세요. 에이전트나 서버가 없어도 됩니다. 웹 폰트를 불러올 때는 인터넷 연결이 필요합니다. [현재 브랜치의 데모 소스 보기](examples/demo-job/concepts/index.html)

1. **A**에서 **Stall**을 누르면 가마 온도가 예정보다 느리게 오르는 모습이 보입니다.
2. **B**를 확대해 온도 슬라이더를 움직여 보세요. **C**에서는 화면 안을 스크롤하면 밤새 가마의 온도가 어떻게 변했는지 볼 수 있습니다.
3. **Pick B**를 누르고 **Typography from**에서 **A**를 골라 **Original**과 비교하세요. 제목과 본문의 글꼴은 바뀌고 기울어지는 숫자의 글꼴은 유지됩니다. **Copy reply**로 선택 정보를 복사해 에이전트에 전달하세요.

Conelark는 가상의 제품입니다. 이 예제는 [기획서](examples/demo-job/BRIEF.md)만으로 만들었습니다. 실제 프로젝트에서는 직접 확인한 레퍼런스와 각 자료에서 가져온 아이디어를 기록합니다.

## 오프라인 예제

[비교 보드 5개와 영화제 포스터를 ZIP으로 내려받거나](https://github.com/sh5623/showpiece/releases/download/v0.2.0/showpiece-offline-boards.zip) 아래에서 하나씩 열어 보세요. 가방 보드는 실시간 조합을 지원하고, 나머지 네 보드는 조합 요청 문구를 작성해 줍니다. 보드마다 HTML 파일 하나에 작동하는 시안 두 개가 들어 있습니다. 기기 기본 글꼴을 사용하므로 내려받은 뒤에는 인터넷 없이도 쓸 수 있습니다. 모든 동작은 샘플 데이터로 진행됩니다.

| 비교 보드 | 직접 해 보기 | 요청 원문 |
|---|---|---|
| [배차 관제](https://seungho-apps.vercel.app/showpiece-assets/boards/dispatch.html) | 지연된 배송만 표시하고 M-44를 재배정한 뒤 필터를 유지한 채 취소합니다. | [배차](evals/blind/dispatch.txt) |
| [가방 쇼핑 · 영어](https://seungho-apps.vercel.app/showpiece-assets/boards/shop.html) | 두 크기의 가격을 비교하고 5 L의 Lake 색상을 고른 뒤 Clay로 바꿉니다. | [쇼핑](evals/blind/shop.txt) |
| [영화제 상영표](https://seungho-apps.vercel.app/showpiece-assets/boards/festival.html) | 첫 작품을 담고 상영 시간이 겹치는 다른 작품을 추가해 봅니다. | [영화제](evals/blind/festival.txt) |
| [페리 노선 · 영어](https://seungho-apps.vercel.app/showpiece-assets/boards/transit.html) | Bikes only를 켜고 선택된 경로가 어떻게 바뀌는지 확인합니다. | [페리](evals/blind/transit.txt) |
| [분수 학습 · 영어](https://seungho-apps.vercel.app/showpiece-assets/boards/learn.html) | 1/6에서 두 칸 더 채우고 답을 확인합니다. | [학습](evals/blind/learn.txt) |

## 설치

두 방법 중 하나를 고르세요. Claude Code 세션 안에서 플러그인으로 설치할 수 있습니다.

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

이 마켓플레이스에서 이미 설치했다면 터미널에서 아래 명령을 실행하고 Claude Code를 다시 시작하세요.

```bash
claude plugin marketplace update showpiece
claude plugin update showpiece@showpiece
```

또는 프로젝트 폴더에서 사용하는 에이전트에 맞는 줄만 실행하세요. 모든 프로젝트에서 쓰려면 `-g`를 추가합니다.

```bash
npx skills add sh5623/showpiece -a claude-code
npx skills add sh5623/showpiece -a codex
```

새 프로젝트에서 아래 요청으로 시작해 보세요. Codex에서는 `$showpiece`로 직접 부를 수도 있습니다.

```text
showpiece로 동네 도예 공방 예약 페이지를 디자인해 줘.
수업 목록과 남은 자리, 대기 신청을 샘플 데이터로 보여 주는 시안 두 개를 만들어 줘.
비교 보드까지만 보여 주고 구현은 기다려 줘.
```

[Claude Code 설정](skills/showpiece/references/agents/claude-code.md) · [Codex 설정](skills/showpiece/references/agents/codex.md)

같은 요청으로 만든 시안을 비교하려면 [블라인드 평가 방법](evals/blind/README.md)을 참고하세요. [오프라인 평가 과제](evals/blind/README.md#offline-product-suite)에는 배차 관제, 쇼핑, 영화제, 대중교통, 시각 학습이 있습니다. 평가자는 어떤 스킬로 만들었는지 모른 채 첫 화면을 채점하고, 조작은 별도로 검사합니다.

## 흐름

![showpiece 의 흐름: Brief, Scout, Concepts, Build, Review 다섯 단계가 차례로 있고, 단계마다 앞에 관문이 있으며, 사용자가 시안 하나를 고르는 지점과 고치기 위해 Review 에서 Build 로 돌아가는 화살표가 있다](docs/images/flow.svg)

| 단계 | 하는 일 | 남는 것 |
|---|---|---|
| 1. `brief` | 프로젝트를 먼저 읽고, 한 번에 최대 5개를 추천 답과 함께 묻습니다 | `BRIEF.md` |
| 2. `scout` | 웹 접근이 가능하면 실제 사이트 6~8개를 살핍니다. 접근이 제한되면 직접 확인한 자료와 제한 사유를 기록합니다 | `REFERENCES.md` |
| 3. `concepts` | 6개 축 중 4개 이상이 다른 HTML 시안 2~3개를 그리고 비교합니다. 시안마다 포기한 것, 질문마다 앞선 시안, 다른 시안을 골라야 하는 조건을 적습니다 | `concepts/` |
| 4. 고르기 | 사용자가 시안이나 조합을 승인합니다. 동작 명세가 있으면 기준을 기록합니다 | `DIRECTION.md`, `chosen/`, 기록 시 `behavior.lock.json` |
| 5. `build` | 프로젝트 스택으로, 한 방부터, 모든 상태를 가짜 데이터와 함께 구현합니다 | 프로젝트 코드 |
| 6. `review` | 점수 없이 첫인상을 비평하고, 승인한 동작과 구현 화면을 검사합니다. 최대 3회 수정합니다 | `REVIEW.md` |

에이전트는 단계마다 필요한 자료가 채워졌는지 확인합니다. 시안을 보여 주기 전에는 비교 근거, 레퍼런스 이름, 장단점, 구현 위험과 패턴 검사 결과를 확인하고 시안을 `concepts/index.html` 하나에 담습니다. 저장소를 내려받았다면 Node 20 이상으로 데모 보드를 다시 만들 수 있습니다.

```bash
node skills/showpiece/scripts/concepts-check.mjs examples/demo-job --ready
```

![시안 A를 1440, 768, 390px 너비로 캡처한 모습](docs/images/review-captures.png)

[프로젝트 사이트](https://seungho-apps.vercel.app/showpiece)도 showpiece로 만들었습니다. 아래 영상이나 [휴대폰 화면으로 보는 여섯 단계](docs/images/landing-story.png)에서 과정을 볼 수 있습니다.

https://github.com/user-attachments/assets/33b6a860-7873-4859-8b6a-c066a8953782

## 필요한 것

- **Node 20 이상.** 브라우저를 쓰지 않는 스크립트는 Node 표준 라이브러리만 씁니다.
- **Playwright 와 Chromium**, 브라우저 검사용: `npm i -D playwright && npx playwright install chromium`. `@playwright/test` 가 있는 프로젝트는 Playwright 를 이미 갖췄습니다. 설치 전에 먼저 묻습니다. 브라우저가 없으면 축소 검수만 합니다. 동작 명세가 있는 작업은 구현 전 승인 기준을 기록하려면 Chromium이 필요합니다.
- **웹 접근**이 어려울 때는 로컬 예시나 사용자가 준 스크린샷을 활용합니다. 자료가 없으면 그 이유를 기록하고 제품의 기능과 내용에서 시안 방향을 찾습니다.

인터넷이 제한된 환경이라면 “기기 기본 글꼴을 쓰고 외부 요청 없이 시안까지만 만들어 줘”라고 요청하세요. Chromium을 쓸 수 있으면 외부 리소스를 불러오지 않고도 첫 화면을 비교할 수 있습니다. 직접 검사할 때는 아래 경로와 문구를 바꾸세요. 선택 전에 보여야 할 짧은 문구마다 `--expect`를 붙일 수 있습니다.

```bash
node skills/showpiece/scripts/preview.mjs ".showpiece/my-job" --offline --expect "5월"
```

헤더의 링크와 가입 폼 문구가 같을 때는 `--expect-id join`으로 실제 폼이 보이는지 확인할 수 있습니다. 검사 결과에는 외부 요청 시도와 첫 화면에서 찾지 못한 문구가 표시됩니다. 문구가 여러 요소로 나뉘면 놓칠 수 있고, 문구를 찾았더라도 다른 요소에 가려지거나 읽기 어려울 수 있으니 캡처도 확인하세요.

## 프로젝트에 남는 것

작업 폴더 `.showpiece/<job>/` 에 `BRIEF.md`, `REFERENCES.md`, `concepts/`, `DIRECTION.md`, `direction.json`, `chosen/`, `REVIEW.md` 가 남습니다. 동작 검증을 사용하는 작업에는 `behavior.json`과 승인한 `behavior.lock.json`도 남습니다. 보드에는 시안의 전체 HTML과 화면에 보이는 설명이 들어갑니다. 공유하기 전에 비공개 정보가 있는지 확인하세요. 스크린샷 폴더 `refs/`·`captures/` 는 `.gitignore` 에 추가됩니다. 다음 화면도 같은 방향으로 가려면 `DIRECTION.md` 와 `direction.json` 을 남겨 두세요.

## 하지 않는 것

- 이미지·영상·3D 모델을 만들지 않습니다. 없는 자산은 `ASSET-ORDER.md` 에 적고 이름 붙은 자리 표시로 구현합니다.
- Figma 연동, 네이티브 모바일 앱, 뒷단(서버, 데이터베이스, 로그인)은 다루지 않습니다.
- 묻지 않고 아무것도 설치하지 않습니다.

## 에이전트 지원 범위

Claude Code 와 Codex 가 주 대상입니다. Cursor, Gemini CLI 는 설치 도구 목록에 있지만(`-a cursor`, `-a gemini-cli`) 처음부터 끝까지 검증하지 않았습니다. `SKILL.md` 폴더를 읽는 다른 에이전트는 `skills/showpiece/` 를 복사해 쓸 수 있습니다.

## 라이선스

MIT, [LICENSE](LICENSE) 참고. 이 저장소에는 서체, 제3자 코드, 남의 사이트 캡처가 들어 있지 않습니다. [library](skills/showpiece/library/) 에 나오는 것을 쓰기 전에는 현재 라이선스를 직접 확인하세요. 구현마다 들여온 것은 `REVIEW.md` 에 기록됩니다.

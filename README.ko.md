# showpiece

**만들기 전에 직접 써 보고 고르세요.** Claude Code나 Codex에 한 번 요청하면 작동하는 웹 시안 두세 개가 나옵니다. 한쪽의 레이아웃에 다른 쪽의 글꼴과 색을 입혀 보고 구현할 방향을 정하세요.

[**설치 없이 체험하기 →**](https://seungho-apps.vercel.app/showpiece) · [제품 5종과 시안 10개](#제품-5종과-시안-10개) · [설치](#설치) · [English](README.md)

```bash
npx skills add sh5623/showpiece
```

[![같은 가방을 두 가지 디자인으로 조작해 보는 Showpiece 첫 화면](docs/images/try-showpiece.png)](https://seungho-apps.vercel.app/showpiece)

## 첫 화면에서 해 보기

[비교 화면 열기](https://seungho-apps.vercel.app/showpiece) · 로그인이나 설치 없이 체험할 수 있습니다.

1. **Try the demo**를 누르세요. 두 시안에서 같은 5 L 가방이 품절로 바뀝니다. 한쪽에서 Clay로 바꾸면 다른 쪽도 함께 바뀝니다.
2. **Pick B**로 B의 레이아웃을 고르고 글꼴과 색상에 각각 A를 적용해 보세요. 고른 상품은 그대로입니다.
3. **Use this pick**을 누르면 선택한 스타일이 첫 요청문에 반영됩니다. **My project**로 내 프로젝트에 적용하거나 **Demo shop**으로 예제를 따라 해 보세요. 사용자가 복사해 전달한 내용만 에이전트에 넘어갑니다.

## 설치

프로젝트 폴더에서 맨 위 명령을 실행하고 에이전트를 고르세요. 사용할 에이전트를 바로 지정하려면 아래 두 줄 중 하나를 실행하세요.

```bash
npx skills add sh5623/showpiece -a claude-code
npx skills add sh5623/showpiece -a codex
```

### 첫 요청문

새 채팅에서 아래처럼 시작하세요. Codex에서는 `$showpiece`로 직접 호출할 수도 있습니다.

```text
showpiece로 이 프로젝트의 첫 화면을 새로 디자인해 줘.
지금 쓰는 핵심 기능을 유지하면서 직접 조작할 수 있는 두 가지 안을 보여 줘.
내가 두 안을 써 보고 고를 때까지 구현은 기다려 줘.
```

`.showpiece/<job>/concepts/index.html`에 비교 보드가 생깁니다. 직접 써 보고 남길 부분을 에이전트에게 말해 주세요. 보드의 버튼을 누르는 것만으로 구현을 시작하지 않습니다.

[Claude Code 설정](skills/showpiece/references/agents/claude-code.md) · [Codex 설정](skills/showpiece/references/agents/codex.md) · [내 스타일로 요청문 만들기](https://seungho-apps.vercel.app/showpiece#install)

<details>
<summary>Claude Code 플러그인으로 설치하거나 업데이트하기</summary>

Claude Code 안에서 두 명령을 차례로 실행하세요.

```text
/plugin marketplace add sh5623/showpiece
/plugin install showpiece@showpiece
```

같은 마켓플레이스에서 이미 설치했다면 터미널에서 업데이트하고 Claude Code를 다시 시작하세요.

```bash
claude plugin marketplace update showpiece
claude plugin update showpiece@showpiece
```

</details>

## 제품 5종과 시안 10개

<p>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/stay.html"><img src="docs/images/showcase-stay.png" width="49%" alt="호숫가의 2박을 고르는 Nagi"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/chair.html"><img src="docs/images/showcase-chair.png" width="49%" alt="주황색 라운지체어의 소재와 프레임"></a>
<br>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/run.html"><img src="docs/images/showcase-run.png" width="32%" alt="선수가 달리는 Nightshift 러닝 코스 선택 화면"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/pulse.html"><img src="docs/images/showcase-pulse.png" width="32%" alt="지구본에서 확인하는 지역별 API 트래픽"></a>
<a href="https://seungho-apps.vercel.app/showpiece-assets/showcase/press.html"><img src="docs/images/showcase-press.png" width="32%" alt="곡선의 밀도로 만드는 그래픽 포스터"></a>
</p>

[데스크톱과 휴대폰 화면 비교](https://seungho-apps.vercel.app/showpiece#offline) · [보드 5개와 요청문 ZIP 다운로드](https://raw.githubusercontent.com/sh5623/Vibe_app/main/public/showpiece-assets/showcase/showpiece-gallery.zip)

위 이미지를 누르면 각 제품의 시안 두 개를 비교할 수 있습니다. 보드마다 HTML 파일 하나에 두 시안과 실시간 조합 기능이 들어 있습니다. 모두 가상의 제품과 샘플 데이터를 사용합니다. 숙소·가구·러닝 사진은 별도로 AI로 제작해 시안에 제공했습니다.

| 보드 열기 | 직접 해 볼 일 | 요청문 |
|---|---|---|
| [Nagi · 숙소](https://seungho-apps.vercel.app/showpiece-assets/showcase/stay.html) | 호수 풍경과 날짜별 예약표를 비교하세요. 만실인 주말을 확인하고 다른 날을 저장해 보세요. | [숙소](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/stay.txt) |
| [Foldform Chord · 가구](https://seungho-apps.vercel.app/showpiece-assets/showcase/chair.html) | 벨벳과 프레임을 확대하거나 도면을 펼치세요. 의자 두 개에 배송비가 한 번만 붙는지 확인하세요. | [가구](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/chair.txt) |
| [Nightshift · 러닝](https://seungho-apps.vercel.app/showpiece-assets/showcase/run.html) | 마감된 10K 대신 21K를 선택해 체험용 번호표를 만드세요. 한국어로 동작합니다. | [러닝](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/run.txt) |
| [Pulse · API 모니터링](https://seungho-apps.vercel.app/showpiece-assets/showcase/pulse.html) | 지구본과 응답 시간표에서 느린 구간을 찾아 장애 내역을 확인하고 원래 화면으로 돌아오세요. | [모니터링](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/pulse.txt) |
| [Overtone Studio · 그래픽 도구](https://seungho-apps.vercel.app/showpiece-assets/showcase/press.html) | 모양과 잉크, 선의 밀도를 바꾸세요. 한 버전을 저장하고 다른 그림을 만든 뒤 원래 그림을 불러오세요. | [그래픽](https://github.com/sh5623/Vibe_app/blob/main/public/showpiece-assets/showcase/press.txt) |

## 둘 다 품절인데 한쪽만 담긴다면?

디자인을 구현하면서 품절 상품의 담기 버튼이 다시 활성화될 수 있습니다. [동작 검증 보고서 비교](https://seungho-apps.vercel.app/showpiece#replay)에서 데스크톱과 휴대폰 모두 7단계에서 차이를 발견한 예를 볼 수 있습니다.

1. **기획과 조사** — 핵심 과제와 제약, 참고할 사례를 정합니다. 접근이 제한되면 실제 확인한 자료만 기록합니다.
2. **시안 비교** — 같은 동작 직후의 화면을 나란히 놓고 봅니다. 체크리스트를 적용하기 전에 첫인상을 자유롭게 비평합니다. **Save HTML**로 저장한 디자인은 초기 상태에서 열립니다. **Copy reply**로 전달한 조합 정보로 에이전트가 선택안을 재현합니다.
3. **구현과 검토** — 승인한 시안에서 명세의 동작을 확인하고 구현 후에 같은 순서로 검사합니다. 확인하지 못한 항목은 미확인으로 남깁니다. 글꼴과 배치, 명세에 없는 동작은 별도로 검토합니다.

[조합](skills/showpiece/references/live-mix.md) · [상태별 비교](skills/showpiece/references/compare-states.md) · [디자인 비평](skills/showpiece/references/art-direction.md) · [동작 검증](skills/showpiece/references/behavior.md)

<details>
<summary>저장소를 내려받아 검증 예제 실행하기</summary>

Node 20 이상과 Playwright, Chromium을 준비한 뒤 저장소 루트에서 실행하세요.

```bash
node scripts/demo-replay.mjs
```

임시 폴더에서 실행됩니다. **Compare states**에서 **390 px**을 고른 다음 **Step 5**의 품절 화면과 **Step 13**의 영수증, 취소 버튼을 살펴보세요. 정상 구현과 결함을 넣은 구현의 보고서를 따로 열어 볼 수 있습니다.

[동작 명세 예시](examples/sling/behavior.json) · [Conelark 시안 세 가지](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html) · [블라인드 평가 방법](evals/blind/README.md) · [이전 오프라인 과제](https://github.com/sh5623/showpiece/releases/download/v0.2.0/showpiece-offline-boards.zip)

</details>

<details>
<summary>실제 보드와 검토 화면 보기</summary>

![기획, 조사, 시안 비교, 사용자 선택, 구현, 검토를 거치는 과정](docs/images/flow.svg)

[![가마 온도를 세 가지로 표현한 Conelark 시안 비교](docs/images/concept-board.png)](https://seungho-apps.vercel.app/showpiece-assets/demo/showpiece.html)

![Conelark의 첫 시안을 1440px, 768px, 390px에서 검토하는 모습](docs/images/review-captures.png)

</details>

## 요구사항과 지원 범위

- 스크립트는 **Node 20 이상**에서 실행합니다. 다운로드한 예제 보드는 브라우저만 있으면 됩니다.
- 브라우저 검사와 동작 검증에는 **Playwright와 Chromium**이 필요합니다. 필요한 프로젝트에서 `npm i -D playwright && npx playwright install chromium`으로 설치하세요. 에이전트는 설치 전에 먼저 묻습니다.
- 웹에 접근할 수 없으면 사용자가 제공한 화면이나 로컬 예시, 기획서에서 시작합니다. Conelark 데모에서 웹폰트를 쓰려면 인터넷이 필요합니다.
- showpiece는 이미지·영상·3D 모델을 생성하지 않습니다. 제공한 자료를 사용하고 필요한 자산을 알려 줍니다. 웹 화면이 대상이며 네이티브 앱, 서버, 로그인, 결제 구현은 지원 범위에 포함되지 않습니다.
- 기본 대상은 **Claude Code와 Codex**입니다. 다른 에이전트도 `SKILL.md`를 지원하면 [스킬 폴더](skills/showpiece/)를 복사할 수 있습니다. Cursor와 Gemini CLI는 전체 흐름을 검증하지 않았습니다.

작업은 `.showpiece/<job>/`에 남습니다. 보드를 공유하기 전에 포함된 HTML과 설명에 비공개 정보가 있는지 확인하세요. 참고 자료와 비공개 비교 보고서는 로컬에 보관하세요. 동작 검증은 신뢰할 수 있는 샘플 데이터로 진행하세요.

## 라이선스

[MIT](LICENSE). 추가할 자산과 글꼴의 라이선스는 직접 확인하세요. [스킬 사용법](skills/showpiece/SKILL.md) · [릴리스](https://github.com/sh5623/showpiece/releases) · [프로젝트 사이트](https://seungho-apps.vercel.app/showpiece)

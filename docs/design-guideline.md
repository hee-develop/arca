# arca 디자인 가이드라인

> **대상**: `arca`의 화면·컴포넌트·CSS를 작성하거나 수정하는 모든 작업자(사람·AI 에이전트).  
> **원칙**: 새 도구 화면이나 UI를 설계·구현하기 전에 이 문서를 먼저 읽고, 완료 전 마지막 절의 **시각 검수 체크리스트**를 통과해야 한다.

---

## 1. 디자인 정체성 (Why arca looks like arca)

`arca`의 디자인 언어는 **아카이벌 스위스 에디토리얼(Archival Swiss Editorial)**이다.  
화려한 SaaS 대시보드나 둥글고 폭신한 모바일 앱이 아니라, **정갈한 종이 색인 카드와 정밀 도구함**의 감각을 따른다.

### 5가지 핵심 원칙

1. **선으로 구조를 세우고, 여백으로 숨을 쉰다**  
   영역의 경계는 짙은 배경 덩어리나 그림자가 아니라 **`1px solid var(--line)` 헤어라인**과 정돈된 여백으로 만든다. 면 농도(`--panel`, `--panel-2`, `--canvas-bg`)는 미리보기 캔버스·입력창·패널처럼 물리적 역할이 분명할 때만 절제해 쓴다.
2. **직각에 가까운 단정한 기하학 (`2px`)**  
   모든 컨테이너·버튼·입력·칩·배지는 `--radius` (`2px`)를 쓴다. 둥근 카드(`8-16px`)나 알약형(`999px`) 버튼·스위치는 쓰지 않는다.
3. **완전한 플랫 표면 (No Shadow)**  
   패널·카드·목록 행·세그먼트 스위치에는 그림자를 넣지 않는다(`--shadow-card: none`). 그림자(`--shadow-float`)는 화면 위에 실제로 떠 있는 토스트·부유 상태바·팝오버/모달에만 허용한다.
4. **잉크가 주역, 포레스트 그린은 외과적 강조**  
   주요 실행 버튼(CTA)은 잉크(`button.primary`, 라이트 검정 / 다크 아이보리)다. 포레스트 그린(`--accent`)은 선택 상태, 활성 탭 표시, 포커스 링, 모노 번호(`01`, `02`), 완료 상태처럼 **눈이 가야 할 표식**에만 아껴 쓴다.
5. **장식 없는 실용성**  
   도구 화면에 마케팅용 히어로 배너, 감탄사, 장식 이모지, 그라데이션, 바운스 애니메이션을 넣지 않는다. 사용자는 도구를 열자마자 바로 작업을 시작할 수 있어야 한다.

---

## 2. 색 토큰 시스템 (`src/styles/tokens.css`)

**색상 값(hex, `rgb()`, `hsl()`)을 도구 CSS에 직접 쓰거나 `color-mix()`로 새 표면색을 만들어 쓰지 않는다.**  
모든 색은 `src/styles/tokens.css`에 정의된 토큰만 사용한다.

> 유일한 예외: PDF 페이지·인쇄 용지·QR 코드처럼 **물리적 흰 종이** 자체가 콘텐츠인 요소는 다크 모드에서도 `#ffffff` 바탕을 유지할 수 있다.

### 표면 (Surface)

| 토큰 | 라이트 | 다크 | 용도 |
| --- | --- | --- | --- |
| `--bg` | `#f5f3ee` | `#111110` | 기본 페이지 바탕 (아카이벌 페이퍼 / 옵시디언 잉크) |
| `--bg-elevated` | `#faf8f4` | `#171715` | 고정 카드·토스트처럼 살짝 밝은 종이/잉크 면 (항상 `1px` 테두리 동반) |
| `--panel` | `#faf8f4` | `#171715` | `.panel`·`.busy` 컨테이너 면 (항상 `1px solid var(--line)` 동반) |
| `--panel-2` | `#efece5` | `#1e1e1b` | 패널 내부의 중첩 행(`.pack-row`)·보조 정보 바 등 한 톤 눌러 주는 면 |
| `--input-bg` | `#ffffff` | `#181816` | `<input>`, `<textarea>`, `<select>` 입력 면 |
| `--canvas-bg` | `#ebe8e0` | `#0c0c0b` | 문서 미리보기·이미지 편집·룰렛/사다리 캔버스의 작업대 바탕 |

### 잉크 · 텍스트 (Ink & Text)

| 토큰 | 라이트 | 다크 | 용도 |
| --- | --- | --- | --- |
| `--ink` | `#141413` | `#efece6` | 주 CTA(`button.primary`) 배경, 강한 반전·강조 테두리 |
| `--text` | `#141413` | `#efece6` | 제목·본문 기본 텍스트 |
| `--text-2` | `#3d3c39` | `#c6c2b8` | 보조 설명 텍스트, 비활성 칩·스위치 라벨 |
| `--muted` | `#6e6c66` | `#8e8b82` | 힌트·메타데이터·placeholder (`--bg`와 `--panel` 위에서만 사용) |

> **대비 주의**: 라이트 모드에서 `--muted`(`#6e6c66`)는 `--bg` 위에서는 WCAG AA(4.73:1)를 통과하지만, **`--panel-2`(4.45:1)·`--canvas-bg`(4.29:1) 위에서는 4.5:1 아래로 떨어진다.** `--panel-2`나 `--canvas-bg` 위의 보조 글자는 반드시 `--text-2`를 쓴다.

### 경계선 (Hairline)

| 토큰 | 라이트 | 다크 | 용도 |
| --- | --- | --- | --- |
| `--line` | `#dcd8cf` | `#282724` | 기본 `1px` 구조 구분선·테두리 |
| `--line-strong` | `#141413` | `#efece6` | 토스트 외곽·호버 시 강조 테두리 |
| `--line-dashed` | `#c5c0b5` | `#3a3934` | 드롭존 점선 테두리 (`1.5px dashed`) |

### 강조 · 상태 (Accent & Semantic)

| 토큰군 | 용도 | 주의사항 |
| --- | --- | --- |
| `--accent`, `--accent-hover` | 활성 탭 밑줄, 선택 테두리, 포커스 링, 링크, 모노 인덱스(`01`) | 장식용으로 남발 금지 |
| `--accent-soft`, `--accent-tint`, `--accent-line` | **선택된 상태**(`aria-pressed="true"` 칩·셀), 드롭존 호버, 업데이트 배너 | **일반 실행 버튼(예: `+ 추가`)에 사용 금지** — 선택된 칩과 혼동됨 |
| `--accent-solid`, `--accent-ink` | `button.accent` (예외적 브랜드 강조 CTA), 진행률 바 채움 | 기본 CTA는 `button.primary` 우선 |
| `--accent-on-invert` | `--hover-bg` 반전 행 위의 강조색(핀·아이콘·배지) | 일반 바탕에 직접 쓰지 않음 |
| `--ok`, `--ok-bg`, `--ok-line` | 완료·저장됨·정상 상태 | |
| `--warn`, `--warn-bg`, `--warn-line` | 부분 완료·주의·진행 중 점 | |
| `--bad`, `--bad-bg`, `--bad-line` | 오류 배너, 잘못된 항목, `button.danger` 호버 | 평소 버튼 배경을 빨갛게 채우지 않음 |

> **대비 주의**: 경고·오류 바탕(`--warn-bg`, `--bad-bg`) 위의 글자는 WCAG AA(4.5:1) 대비를 확보하기 위해 `--text`를 쓴다.

### 호버 · 반전 · 부유 (Interactive & Float)

- `--hover`, `--hover-line`: 일반 버튼·링크 호버
- `--hover-bg`, `--hover-ink`, `--hover-muted`, `--hover-line-invert`: 홈 색인 행·고정 카드의 스위스 반전 호버
- `--scrim`: 모달·다이얼로그 뒤 반투명 가림막
- `--shadow-float`: `.tool-toast`, `.busy`, 팝오버·모달 전용. 카드·패널·행·스위치에는 금지(`--shadow-card: none`).

---

## 3. 타이포그래피 & 문체

### 폰트 패밀리

- **`--font-sans`**: 모든 UI, 제목, 본문, 버튼. 외부 웹폰트 CDN을 추가하지 않는다(오프라인·속도 원칙).
- **`--font-serif`**: 상단바 브랜드 워드마크(`arca`) **단 한 곳에만** 쓴다. 도구 화면 제목·인용·결과에 쓰지 않는다.
- **`--font-mono`**: 모든 **숫자와 기계적 메타데이터** — 인덱스(`01`, `02`), 개수(`3개`), 파일 크기(`25KB`), 해상도(`600×900`), 페이지 위치(`1 / 6`), 확장자(`.pdf`), 단축키(`/`), 배지, 타이머·계산 결과 수치.
  - 숫자를 표시하는 모든 모노 요소에는 반드시 **`font-variant-numeric: tabular-nums`**를 함께 쓴다(숫자가 바뀔 때 폭이 흔들리지 않게).

### 타입 스케일

임의의 소수점 크기(`10.5px`, `15.5px` 등)를 새로 늘리지 말고 아래 단계 안에서 고른다.

| 역할 | 크기 | 굵기 | 자간 · 행간 | 폰트 |
| --- | --- | --- | --- | --- |
| 페이지 제목 (`ToolHeader h1`) | `clamp(22px, 2.6vw, 30px)` | `700` | `-0.025em` / `1.25` | `--font-sans` |
| 결과 핵심 수치 (계산기·타이머 등) | `clamp(28px, 4vw, 44px)` | `700` | `-0.02em` / `1.1` | `--font-mono` (`tabular-nums`) |
| 섹션 제목 (`h2`, `.panel-head h2`) | `14.5-15px` | `680-700` | `-0.01em` / `1.3` | `--font-sans` |
| 하위 제목 / 목록 항목명 | `14px` | `600-650` | 기본 / `1.4` | `--font-sans` |
| 본문 기본 (`body`) | `15px` (안내·설명은 `14px`) | `400` | 기본 / `1.58-1.65` | `--font-sans` |
| 컨트롤 (버튼·입력·칩·탭) | `13-13.5px` (`small`은 `12.5px`) | `500-600` | 기본 | `--font-sans` |
| 보조 힌트 (`.hint`) | `13px` | `400` | 기본 / `1.55` | `--font-sans` |
| 메타 · 카운트 · 배지 | `11-12px` | `500-600` | `0.02-0.04em` | `--font-mono` (`tabular-nums`) |

### 한국어 조판 & 문체

- `body` 기본인 `word-break: keep-all`과 `overflow-wrap: break-word`를 유지한다. 파일명·URL처럼 공백 없는 문자열만 `overflow-wrap: anywhere` 또는 한 줄 말줄임(`text-overflow: ellipsis`)을 쓴다.
- **담백한 설명체**를 쓴다. 과장·마케팅 문구("초간편!", "놀라운 속도로")와 장식용 이모지(`✨`, `🚀`, `📄`)를 UI 문구에 넣지 않는다.
- 안내 문장은 사용자가 지금 할 행동을 짧게 말한다(예: `PDF나 사진을 끌어다 놓거나 눌러서 고르세요`).

---

## 4. 간격 · 반경 · 아이콘 규격

### 간격 리듬 (4px 기반)

- **밀착 요소**(아이콘과 라벨, 배지 내부): `4px`, `6px`, `8px`
- **컨트롤·행 내부**: `10px`, `12px`, `14px`, `16px`
- **패널 패딩 / 섹션 간격**: `20px`, `24px`, `32px`, `36px`
- **도구 본문과 `.guide` 사이**: `shell.css` 기본값(`margin-top: 36px; padding-top: 22px; border-top: 1px solid var(--line)`)을 그대로 따른다.

### 반경

- 모든 박스·버튼·입력·칩·배지·썸네일 프레임: `var(--radius)` / `var(--radius-sm)` / `var(--radius-xs)` (`2px`).
- `border-radius: 50%`는 `6-8px` 크기의 작은 상태 점(`.shell-status-dot`)에만 허용한다.

### 아이콘

- 100% 인라인 SVG 선 아이콘을 쓴다.
- 기본 규격: `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth="1.6"`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `aria-hidden="true"`.
- 크기 기준: 상단바·버튼·도구줄 `14-17px`, 목록 행 액션 `16-17px`, 홈 호버·드롭존 `20-22px`.
- 이모지를 아이콘 대용으로 쓰지 않는다. (예외: 홈 즐겨찾기 핀의 단색 유니코드 기호 `★` / `☆`처럼 기존 껍데기에 고정된 기호.)

---

## 5. 공통 컴포넌트 규격 (`base.css` · `shell.css`)

새 UI를 짜기 전에 `src/styles/base.css`와 `src/styles/shell.css`에 이미 있는 프리미티브를 먼저 쓴다. 같은 기능에 새 클래스를 발명하지 않는다.

### 버튼 계층 (한 작업 영역에 `primary`는 1개만)

| 등급 | 클래스 | 시각 표현 | 사용 예 |
| --- | --- | --- | --- |
| **1순위 주 실행 (Primary)** | `button.primary` | `--ink` 배경 / `--bg` 글자 / `font-weight: 600` | `PDF 합치기`, `변환하기`, `추첨 시작`, `앱 설치` |
| **2순위 보조 실행 (Default)** | `button` | 투명 배경 / `1px solid var(--line)` / 호버 시 `--hover` + `--hover-line` | `+ 파일 추가`, `미리보기 켜기`, `초기화`, `복사` |
| **3순위 약한 실행 (Ghost)** | `button.ghost` (`+ .small`) | 투명 배경·무테두리 / `--text-2` | `전체 지우기`, `끄기/켜기`, `닫기` |
| **위험 실행 (Danger)** | `button.danger` | 평소 기본·고스트 외형, **호버 시에만** `--bad-bg` / `--bad-line` / `--bad` | `제거`, `모두 지우기` |
| **브랜드 강조 (Accent)** | `button.accent` | `--accent-solid` 배경 / `--accent-ink` 글자 | 업데이트 배너 등 예외적 강조에만 제한 사용 |

- **금지**: 일반 실행 버튼(예: `+ 파일 추가`)에 `--accent-soft` + `--accent-line` 배경을 칠하지 않는다. `--accent-soft`는 선택된 상태 전용이다.

### 선택 · 전환 컨트롤

- **옵션 선택 칩 (`.chips` + `button.chip`)**:  
  `base.css`의 `.chips`와 `button.chip[aria-pressed="true"]`를 그대로 쓴다. 선택 시에만 `--accent-soft` + `1px solid var(--accent)` + `--accent` 텍스트.
- **보기 전환 / 내부 탭 (2개 이상 모드 전환)**:  
  아래 둘 중 하나만 쓴다.
  1. **에디토리얼 밑줄 탭** (추천 — 홈 `.cat-tabs` / `.cat-tab`과 동일): 하단 `1px solid var(--line)` 기준선 위에 선택된 탭만 `2px solid var(--accent)` 밑줄.
  2. **1px 헤어라인 결합 버튼 그룹**: `1px solid var(--line)` 테두리를 공유하는 플랫 버튼 나열. 선택된 버튼은 `background: var(--ink); color: var(--bg)` 또는 `background: var(--accent-soft); color: var(--accent); border-color: var(--accent)`.
  - **금지**: 회색 트랙(`--panel-2`) 위에 `box-shadow`가 달린 흰색 알약(iOS 스타일 세그먼트 컨트롤)을 만들지 않는다.
- **체크 스위치 (`.switch`)**: `base.css`의 `.switch` + 네이티브 `<input type="checkbox">`(`accent-color: var(--accent)`).

### 컨테이너 · 목록 · 상태

- **도구 헤더 (`<ToolHeader />`)**:  
  제목·설명과 우측 `.tool-actions`를 담고, 하단 `1px solid var(--line)` 헤어라인으로 본문과 구분한다. 도구 CSS에서 이 구분선을 없애지 않는다.
- **패널 (`.panel` + `.panel-head`)**:  
  `background: var(--panel)` + **`1px solid var(--line)`** + `padding: 20px`. 경계선 없는 `--panel-2` 덩어리를 단독으로 띄워 놓지 않는다.
- **목록 행 (파일·항목·내역 리스트)**:  
  `Home`(`.index-row`)과 `About`(`.about-item`)의 리듬을 따른다. `border-top` / `border-bottom: 1px solid var(--line)`로 행을 나누고, 좌측 모노 인덱스(`01`, `02`, `--accent`), 본문, 우측 액션으로 정렬한다. 행을 `color-mix` 떠 있는 카드로 쪼개지 않는다.
- **드롭존 (`<button type="button" className="dropzone">`)**:  
  - 반드시 `<button>`으로 만든다(`div` 금지 — 키보드 접근성).
  - `1.5px dashed var(--line-dashed)` 프레임. 호버 시 `border-color: var(--accent); background: var(--accent-soft)`.
  - **내부 구성은 최대 3줄로 간결하게**: 선 아이콘(선택) + 굵은 행동 문구 1줄 + 지원 형식·단축키 안내 1줄. `<button class="dropzone">` 안에 버튼처럼 보이는 `<span class="drop-cta">`를 또 넣지 않는다(이중 버튼 어포던스 금지).
  - 파일이 이미 있을 때 추가용 작은 드롭존은 `.dropzone.compact`, 창 전체 드래그 시에는 `.drop-overlay`를 쓴다.
- **오류·안내 배너 (`.banner.error`)**: `1px solid var(--bad-line)` + `--bad-bg` + `--text` 글자 + 닫기 `button.dismiss`.
- **배지 · 카운트 (`.badge`, `.row-badge`, `.count`)**: `--font-mono`, `tabular-nums`, `11-12px`. 위치·상태 배지(예: `1 / 6`, `저장됨`)에도 `1px solid var(--line)` 또는 상태선(`--ok-line` 등)을 붙여 무테두리 회색 칩이 되지 않게 한다.
- **고정(Sticky) 바**: 상단바(`.appbar`)와 마찬가지로 `background: var(--bg)` + **`1px solid var(--line)`** (`border-bottom` 또는 `border-top`)으로 경계를 마감한다. 스크롤 콘텐츠를 가리기 위해 `linear-gradient` 페이드나 가짜 `box-shadow` 마스킹을 쓰지 않는다.
- **처리 중 (`.busy`) / 빈 상태 (`.empty`)**: `base.css` 클래스를 그대로 쓴다.

---

## 6. 도구 레이아웃 간략 규칙

껍데기 `.inner-wrap`의 기본 최대 폭은 **`960px`**이다. 모든 도구는 `← 홈` 링크 → `<ToolHeader />` → 도구 본문 → `<Guide />` 순서를 따른다.

1. **기본 단일·스택 도구** (변환·단순 입력·설정형):  
   `960px` 안에서 `입력 → 옵션 → 실행/결과` 순으로 수직 배치한다. 영역 간 경계는 `1px solid var(--line)` 또는 `.panel`로 나눈다.
2. **2열 작업대 도구** (PDF·이미지 등 편집 목록과 실시간 미리보기가 동시에 필요한 경우):  
   데스크톱(`>900px`)은 좌측 조작·목록 + 우측 `sticky` 미리보기, `900px` 이하는 `조작 → 미리보기 → 저장` 1열로 쌓는다. 미리보기 캔버스 컨테이너는 `background: var(--canvas-bg)`에 **`1px solid var(--line)`** 외곽선을 둘러 문서·이미지가 놓이는 작업대임을 명확히 한다. (폭 확장이 여러 도구에 필요하면 도구 CSS에서 `.inner-wrap:has(...)`로 우회하지 말고 껍데기 공용 옵션을 먼저 논의한다.)
3. **계산·측정·텍스트 도구** (계산기·단위 변환·글자 수·타이머):  
   **결과 수치가 주인공**이다. 결과 영역 상단에 큰 `--font-mono` (`tabular-nums`) 수치를 두고, 세부 내역은 `1px solid var(--line)` 표·키-값 행으로 정리한다. 카드 안에 카드를 중첩하지 않는다.
4. **인터랙티브 캔버스 도구** (룰렛·사다리·제비뽑기):  
   캔버스는 `1px solid var(--line)` 프레임 안에 두고, 여러 항목을 구분할 다중 색이 필요할 때는 형광 원색·무지개 그라데이션 대신 채도를 낮춘 아카이벌 톤(잉크·포레스트·오커·테라코타·슬레이트·세이지 등)을 써서 라이트·다크 모드 모두 글자 대비를 확보한다.

---

## 7. CSS 스코프 · 껍데기 보호 규칙

1. **껍데기 파일 보호**: 단일 도구를 만들면서 `src/styles/tokens.css`, `src/styles/base.css`, `src/styles/shell.css`의 기존 스타일(특히 `.tool-header`, `.guide`, `button`, `.panel`, `.dropzone`)을 지우거나 바꾸지 않는다. 공용 개선이 필요하면 먼저 이유를 정리해 논의한다.
2. **완전한 스코프 격리**: 한 번 로드된 도구 CSS는 다른 도구로 이동해도 문서에 남는다. 도구 폴더의 `styles.css` 안 모든 셀렉터는 예외 없이 그 도구의 최상위 루트 클래스(예: `.pdf-merge ...`) 아래로 한정한다.
3. **공용 클래스 재정의 최소화**: `.dropzone`, `.chip`, `.panel`, `.guide`를 도구 CSS 안에서 통째로 갈아엎지 않는다. 정말 미세 조정이 필요할 때만 루트 클래스 아래에서 최소 속성만 조정한다.
4. **CSS 단순성 유지**: 레이아웃과 스타일이 복잡해지면 토큰과 헤어라인 규칙에서 벗어났다는 신호다. 꼼수(`box-shadow` 마스킹, `linear-gradient` 페이드, 겹겹이 `:has()` 우회) 대신 단순한 구조로 다시 푼다.

---

## 8. 인터랙션 · 반응형 · 접근성

- **호버와 터치 분리**:
  - 호버 배경·반전 효과는 반드시 `@media (hover: hover)` 안에 둔다(모바일에서 탭한 뒤 hover 상태가 달라붙는 현상 방지).
  - 터치 기기(`@media (pointer: coarse)`)에서 버튼·아이콘 액션의 실제 터치 영역은 최소 **`36-44px`**로 확보한다.
- **제로 레이아웃 시프트 (Zero Layout Shift)**:
  - 상태가 바뀌어도(테마 전환, 탭 선택, 도구줄 활성/비활성, 숫자 카운트 변화) 주변 요소의 폭·높이가 밀리지 않게 고정 높이·고정 폭·`tabular-nums`를 쓴다.
- **모션**:
  - 기본 전환은 `120-150ms ease`, 슬라이딩 인디케이터는 `220ms cubic-bezier(0.22, 1, 0.36, 1)`.
  - `transform: translateY(-2px)` 카드 부양이나 바운스 애니메이션을 쓰지 않는다.
  - 새로 추가한 트랜지션·애니메이션은 `@media (prefers-reduced-motion: reduce)`에서 비활성화한다.
- **브레이크포인트**:
  - `900px` 이하: 태블릿·좁은 창 (2열 → 1열 전환, 상단 여백 축소).
  - `600px` 이하: 모바일 폰 (좌우 패딩 `16px`, 격자 열 수 축소, 가로 넘침 `scrollWidth > innerWidth` 절대 금지).
- **접근성 & 다크모드**:
  - `:focus-visible` 외곽선(`2px solid var(--accent)`)을 제거하지 않는다.
  - 클릭 가능한 UI는 `<button>` 또는 `<a href>`로 만들고, 상태는 `aria-pressed`·`aria-current`·`role="alert"`·`aria-live="polite"`로 전달한다.
  - 다크모드에서 어두운 배경 위에 테두리 없는 어두운 박스를 올려 경계가 뭉개지지 않게 `1px solid var(--line)`을 유지한다.

---

## 9. 에이전트 전용 Do / Don't

AI 에이전트가 작업할 때 가장 자주 범하는 디자인 오류다. 아래 `Don't` 항목이 코드에 하나라도 보이면 수정한다.

| 영역 | Do (이렇게 한다) | Don't (절대 하지 않는다) |
| --- | --- | --- |
| **구조 구획** | `1px solid var(--line)` 헤어라인과 여백으로 구획 | 구분선 없이 `--panel-2` 회색 박스를 둥둥 띄워 구획 |
| **껍데기 일관성** | `.tool-header` 하단선·`.guide` 상단선 유지 | 도구 편의를 위해 `shell.css`의 구분선을 삭제하거나 덮어씀 |
| **강조색 절제** | 주 실행은 `button.primary`, 보조 실행은 기본 `button` | `+ 추가` 같은 일반 버튼에 `--accent-soft` + `--accent-line` 채움 |
| **보기 전환** | 밑줄 탭(`.cat-tab` 방식) 또는 `1px` 플랫 결합 버튼 | 회색 트랙 위 `box-shadow` 흰 알약 세그먼트 스위치 |
| **드롭존** | `<button class="dropzone">` 안에 아이콘·문구·안내만 간결히 | `<button>` 안에 검은 버튼 모양 `<span>` CTA를 중첩 |
| **고정(Sticky) 줄** | `background: var(--bg)` + `1px solid var(--line)` 테두리 | `linear-gradient` 페이드 의사요소 + `box-shadow` 틈 가리기 |
| **색 토큰** | `tokens.css`의 시맨틱 변수만 사용 | hex/rgba 하드코딩, `color-mix()`로 임의의 새 표면색 발명 |
| **목록 행** | `border-top/bottom: 1px solid var(--line)` + 모노 인덱스 | 각 행을 떠 있는 무테두리 카드로 쪼개고 임의 배경색 지정 |
| **그림자·반경** | `border-radius: var(--radius)` (`2px`), `box-shadow: none` | `8-16px` 둥근 모서리, `999px` 알약, 카드/스위치 `box-shadow` |
| **다크모드 대비** | `--panel-2`·`--canvas-bg` 위 보조 글자는 `--text-2` | `--muted`를 그대로 써서 대비 4.5:1 미만 발생 |
| **CSS 스코프** | 모든 도구 스타일을 `.{tool-id}` 루트 아래로 스코프 | 루트 밖 클래스(`.pdf-row` 등)나 `.inner-wrap:has(...)` 남발 |
| **문구·아이콘** | 담백한 한국어 + `24×24`, `strokeWidth="1.6"` 선 SVG | 이모지 아이콘(`📄`, `✨`), 감탄사·마케팅 히어로 배너 |

---

## 10. PR 전 시각 검수 체크리스트

UI 작업을 마치면 반드시 **라이트(데스크톱) · 다크(데스크톱) · 모바일(`390×844`)** 3가지 화면을 직접 캡처해 눈으로 아래 항목을 모두 확인한다.

- [ ] **같은 서비스인가**: 홈(`/`)·소개(`/about`) 화면과 나란히 놓았을 때 같은 스위스 에디토리얼 톤으로 보이는가?
- [ ] **1px 헤어라인**: 헤더·섹션·목록·미리보기·가이드의 경계가 `1px solid var(--line)`으로 또렷하게 잡혀 있는가? 무테두리 회색 덩어리가 떠다니지 않는가?
- [ ] **무그림자·2px 직각**: 토스트·`.busy`·팝오버 외에 `box-shadow`가 없고, 모서리가 전부 `2px` 직각인가?
- [ ] **강조색 규율**: 주 CTA는 `button.primary` 1개이며, `--accent-soft`가 선택된 상태가 아닌 일반 실행 버튼에 쓰이지 않았는가?
- [ ] **타이포·숫자**: 모든 숫자·개수·크기·비율·페이지 번호가 `--font-mono` + `tabular-nums`이며, `--font-serif`가 도구 내부에 쓰이지 않았는가?
- [ ] **토큰 준수**: 도구 CSS에 하드코딩 색(물리적 흰 종이 제외)이나 `color-mix()` 임의 표면색이 없는가?
- [ ] **껍데기·스코프**: `shell.css`·`base.css`를 임의로 고치지 않았고, 도구 CSS의 모든 셀렉터가 루트 클래스 아래에 묶여 있는가?
- [ ] **다크모드**: 다크 모드에서 패널·행·캔버스의 경계가 뭉개지지 않고, 모든 텍스트 대비가 또렷한가?
- [ ] **모바일(`390×844`)**: 가로 스크롤 넘침이 없고, 버튼이 겹치거나 잘리지 않으며, 터치 영역(`36-44px`)과 호버 분리(`@media (hover: hover)`)가 지켜졌는가?
- [ ] **상태 안정성**: 빈 상태·로딩·오류·선택 전환 시 화면이 덜컥거리지 않고(Zero Layout Shift) 키보드 Tab·Enter·Escape만으로 핵심 흐름을 마칠 수 있는가?

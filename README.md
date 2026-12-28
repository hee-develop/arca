# arca

당신을 위한 도구상자. 브라우저 안에서만 돌아가며, 파일과 입력한 내용은 이 기기 밖으로 나가지 않는다.
이름은 라틴어로 궤·상자를 뜻하는 arca 에서 왔다.

지금은 공통 껍데기(상단바·홈·소개·테마·주소·설치·오프라인)만 있고 도구는 아직 없다. 도구는 하나씩 PR 로
더한다([PR 로 기능 더하기](#pr-로-기능-더하기)).

- 스택: Vite + React + TypeScript. 런타임 의존성은 react / react-dom 뿐이다. 도구가 쓰는 라이브러리는 그 도구의
  PR 에서 더한다.
- 라우팅: History API 로 도구마다 실제 주소(`/tool/{id}`)가 있다. 라우터 라이브러리를 쓰지 않는다. [주소와 검색 노출](#주소와-검색-노출) 참고.
- 도구는 `lazy` 로 나눠 받는다. 무거운 라이브러리는 그 도구를 열 때만 내려받는다.
- 테마: 시스템 / 라이트(페이퍼) / 다크(잉크) 3상태. 상단바 버튼으로 순환하며 `localStorage` 에 남는다.
- 로고와 파비콘은 같은 마크(스위스 4-타일 도구함 벡터 마크)다. 고칠 때 `public/favicon.svg` 와 `src/shell/Logo.tsx` 를
  함께 고치고, PNG 5종은 `npm run icons` 로 SVG 에서 다시 뽑는다.
- lazy 청크를 받지 못하면(네트워크 끊김 등) `ErrorBoundary` 가 안내를 띄운다.
- PWA: 설치할 수 있고, 앱 화면과 가벼운 도구는 서비스 워커가 저장해 오프라인에서도 열린다. 큰 라이브러리를 쓰는 도구는
  "모두 받기" 또는 도구별로 골라 오프라인용으로 받아 둔다. [앱: 설치·오프라인](#앱-설치오프라인-pwa) 참고.

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # dist/ 정적 파일 생성 (SITE_URL 은 배포 절 참고)
npm run preview  # 빌드 결과 확인 (http://localhost:5190) — 서비스 워커는 여기서부터 돈다
npm run icons    # public/favicon.svg 에서 파비콘·PWA 아이콘 PNG 5종과 og.png 를 다시 뽑는다
npm run test-cases  # 테스트 목록 docs/test-cases.md 를 다시 만든다
```

## 구조

```
public/                         파비콘·PWA 아이콘·manifest.webmanifest (favicon.svg 가 원본, PNG 는 여기서 뽑은 것)
build/                          빌드 때만 도는 것
  pwa-plugin.ts                 sw.js·offline-packs.json 을 내보내는 Vite 플러그인
  test-cases.ts                 러너의 테스트 목록을 docs/test-cases.md 글로 바꾸는 순수 함수
  pages.ts                      주소마다의 HTML·robots.txt·sitemap.xml 을 만드는 순수 함수
  pages-plugin.ts               위를 내보내고, `vite preview` 가 Cloudflare Pages 처럼 주소를 풀게 하는 플러그인
  pwa-plan.ts                   번들 그래프에서 미리 저장할 파일·도구별 무거운 파일을 가르는 순수 함수
  sw.template.js                서비스 워커 원본 (플러그인이 목록·버전을 채운다)
lint/                           ESLint 설정·도구(루트와 따로 설치 — 린트 절 참고). 루트 eslint.config.js 는 여기를 가리킨다
scripts/icons.mjs               파비콘·PWA 아이콘 PNG 5종과 og.png 생성 (Playwright Chromium 으로 SVG 를 그린다)
scripts/test-cases.mjs          docs/test-cases.md 생성·확인
docs/test-cases.md              테스트 케이스 목록(표식 사이는 자동 생성)
.github/workflows/qa.yml        PR·main 푸시에서 `npm run qa` (CI)
.github/pull_request_template.md  PR 본문 틀
src/
  config.ts                     앱 이름·소개
  App.tsx                       껍데기: 상단바 + 라우팅 + 풀폭 내부 화면
  pages/                        React 없는 원본 글. 앱과 빌드가 함께 읽는다
    meta.ts                     주소·title·description·도구 그룹, 주소 해석(parse)
    headers.ts                  화면 맨 위 제목·설명(ToolHeader)
    guides.ts                   도구 아래 사용법·자주 묻는 질문
  shell/                        여러 도구가 공유하는 것
    Home.tsx  homeState.ts  ToolHeader.tsx  Logo.tsx
    ErrorBoundary.tsx  useTheme.ts
    useRoute.ts  pageMeta.ts                        History API 라우팅, 탭 제목·메타
    Guide.tsx  PageGuide.tsx                        도구 아래 설명 글(lazy)
    toolActive.ts  toolStatus.ts  ToolNotices.tsx   뒤에서 도는 도구(keepAlive)용
    pwa.ts  UpdateBanner.tsx                        설치·서비스 워커 상태 (껍데기)
    AboutPage.tsx  about.css                        소개 화면 (/about, lazy)
    OfflinePage.tsx  offline.css                   오프라인·설치 화면 (/offline, lazy)
    offline.ts                                     오프라인용으로 받기: 받을·둘·지울 파일 계산과 실행
  styles/
    tokens.css                  색 토큰 (아카이벌 페이퍼 라이트 / 옵시디언 잉크 다크)
    base.css                    리셋, 버튼·입력·패널·배지·배너
    shell.css                   상단바·홈 색인·내부 화면
  tools/
    registry.tsx                도구 목록·그룹(이미지 / PDF / 뽑기·추첨 / 생활) — 여기에만 등록하면 된다
    {도구id}/                   도구 하나가 폴더 하나: <이름>Tool.tsx  components/  lib/  styles.css
  shared/
    storage.ts                  localStorage 래퍼 (저장소가 막혀도 도구는 돈다)
e2e/                            Playwright 시나리오
```

## 테스트

```bash
npm run lint       # ESLint — src·build·e2e·tests·scripts·설정 파일
npm run test       # 단위 (Vitest) — 브라우저 없이
npm run test:e2e   # E2E (Playwright) — 실제 빌드를 띄워 시나리오 검증. chromium 전부 + WebKit core
npm run qa         # 린트 + 타입체크 + 테스트 목록 확인 + 단위 + E2E 전부
npm run test:e2e:ui   # 실패 원인을 눈으로 볼 때
```

- **픽스처는 커밋하지 않는다.** 테스트 입력 파일이 필요하면 `tests/fixtures/` 에 생성기를 두고 실행할 때마다 만든다
  (만든 파일은 `tests/fixtures/generated/`, git 제외).
- E2E 는 dev 서버가 아니라 `npm run build` 결과를 띄운다. 빌드가 깨지면 E2E 도 실패한다.
- **E2E 는 전용 포트 5191** 을 쓰고 매번 새로 빌드한다. 포트에 무언가 떠 있으면 재사용하지 않고
  실패한다. 예전에는 `npm run preview`(5190)와 포트를 같이 쓰며 떠 있는 서버를 재사용해서,
  미리보기를 띄워 둔 채 E2E 를 돌리면 **고친 코드를 빌드하지 않고 옛 결과물로 통과**했다.

### 테스트 케이스 목록

`docs/test-cases.md` 는 도구별로 어떤 케이스를 확인하는지 모은 문서다. `npm run test-cases` 가 `vitest list` 와
`playwright test --list` 의 결과로 만든다(테스트를 실행하거나 빌드하지 않는다. Node 22.18 이상 필요).

- `<!-- 자동 생성 시작 -->` 과 `<!-- 자동 생성 끝 -->` 사이만 다시 쓴다. 바깥의 "점검 결과"는 사람이 쓰는 글이라 남는다
- `npm run test-cases:check`(`qa` 에 포함)는 파일을 고치지 않고, 목록이 낡았으면 실패한다
- 어느 도구에도 속하지 않는 테스트 파일은 "공통"에 들어간다. E2E 파일 이름이 도구 id 와 다르면 `build/test-cases.ts` 의
  `E2E_ALIASES` 에 적는다
- PR 본문 틀(`.github/pull_request_template.md`)의 "테스트" 절에 `git diff main -- docs/test-cases.md` 기준 추가·변경·삭제 핵심 요약을 적는다

### WebKit(Safari 엔진) E2E

`playwright.config.ts` 에는 chromium 의 `desktop`·`mobile` 외에 `webkit`(데스크톱)·`webkit-mobile`(아이폰 UA·터치, 뷰포트는 390x844)
프로젝트가 있다. **전부 돌리지 않고 제목 옆에 `{ tag: '@core' }` 를 단 테스트만** 돌린다(`grep: /@core/`). 파일 목록을 따로 들고 있지
않아서, 새 도구의 핵심 시나리오에는 그 테스트에 태그만 달면 WebKit 에서도 돈다.

- 처음 한 번 `npx playwright install chromium webkit` 이 필요하다
- core: 테마, 저작권 줄, 주소 이동, 빈 상태, PWA(매니페스트·서비스 워커 등록·오프라인 새로고침). 서비스 워커·오프라인은
  Playwright 의 WebKit 에서도 돈다
- 크로뮴 전용 API(CDP 터치 제스처 등)를 쓰는 테스트는 core 에 넣지 않는다
- Playwright WebKit(맥)은 받은 파일 이름을 NFD(자모 분리)로 돌려준다. 앱이 정한 이름은 NFC 라, 한글 파일 이름을 비교할 때는
  `download.suggestedFilename().normalize('NFC')` 로 맞춘다

### 커버리지 (측정용)

```bash
npm run coverage   # 터미널에 요약, coverage/index.html 에 파일별 상세(줄·분기별 색칠)
```

`@vitest/coverage-v8` 로 **단위 테스트(Vitest)만** 잰다. 분모는 `src/**/*.ts(x)` 와 `build/**/*.ts` 전부라서 한 번도 불리지 않은 파일은 0% 로 드러난다.
계측이 붙으면 반복 횟수가 많은 테스트가 느려질 수 있어 스크립트가 `--testTimeout=120000` 을 준다.

- **읽는 법**: 숫자보다 `coverage/index.html` 에서 **빨갛게 칠해진 분기**를 본다. "여기가 한 번도 안 불렸다"를 알려 주는 지도다. 화면(`.tsx`)·
  Worker·오디오·Wake Lock 같은 브라우저 의존 코드는 E2E 가 맡으므로 단위 숫자가 낮은 게 정상이고, E2E 가 지나간 자국은 이 숫자에 안 잡힌다
- **이 숫자는 품질 목표가 아니다.** 문턱값을 두지 않았다. 줄이 불렸다는 것은 실행됐다는 뜻이지 결과를 단언했다는 뜻이 아니다 — 단언 없이 호출만 해도 100% 가 된다.
  테스트가 결함을 잡는지는 **코드를 일부러 틀어 실패하는지**(변이 확인)로 본다
- 보고 싶은 곳은 `lib/`·`shared/`·`build/`(순수 로직·공용·빌드)다. 거기서 분기 커버리지가 낮은 파일이 새 테스트를 붙일 후보다

### 커밋 전 관문

- `npm install` 이 `prepare` 스크립트로 `git config core.hooksPath .githooks` 를 걸어, 커밋마다 `.githooks/pre-commit` 이
  빠른 관문(린트 + 타입체크 + 단위 테스트)을 돌린다. 하나라도 실패하면 커밋이 만들어지지 않는다.
- E2E 는 빌드까지 해서 훅에 넣기엔 느리다. 그래서 훅이 대신하지 않는다 — **커밋 전 전체 `npm run qa` 는 AGENTS.md(CLAUDE.md) 로 강제**한다.
  훅은 qa 를 건너뛰고 급히 커밋해도 최소한 타입·단위가 깨진 채로는 못 들어가게 하는 안전망이다.
- 훅은 작업 트리를 검사한다(스테이징된 내용만이 아니다). `git commit --no-verify` 로 우회할 수 있지만 **비상용**이다 —
  쓰면 그 커밋은 검증되지 않았다는 뜻이므로 바로 뒤이어 `npm run qa` 를 돌린다.
- `test.only` / `describe.only` 는 항상 실패한다. Playwright 는 `forbidOnly: true`, Vitest 는 `allowOnly: false` 다 — 기본값은
  CI 가 아닐 때 허용이라, 남겨 둔 `.only` 가 나머지 테스트를 조용히 건너뛴 채 통과하는 일이 로컬에서 생긴다.

### 린트 (ESLint)

`@eslint/js` · `typescript-eslint` · `eslint-plugin-react-hooks` 의 recommended 를 쓴다(타입 정보를 쓰지 않는 규칙만). `react-hooks/exhaustive-deps` 는
경고가 아니라 오류다. 규칙을 통째로 끄지 않는다 — 의도한 패턴은 그 줄에만 `// eslint-disable-next-line <규칙> -- <이유>` 로 이유와 함께 연다.

- **설정과 도구는 `lint/` 에 따로 설치한다.** typescript-eslint 는 `typescript` 의 JS API 를 쓰는데 TypeScript 7(루트, tsc 용)에는 그 API 가 없고
  peer 범위도 <6.1 이다. 루트에 같이 설치하면 보조 패키지가 TS 7 을 잡아 시작하다 죽는다. 그래서 `lint/package.json` 이 TS 6 과 ESLint 일체를 들고
  있고, `npm install` 의 `prepare` 가 `npm ci --prefix lint` 로 설치한다. 루트의 `eslint.config.js` 는 `lint/eslint.config.js` 를 다시 내보낼 뿐이다.
  TS 7 이 JS API 를 되살리고 typescript-eslint 가 따라오면 `lint/` 를 걷고 루트로 옮긴다
- React 훅 규칙 중 `preserve-manual-memoization` 만 경고다 — React Compiler 를 쓰지 않아 지적이 동작에 영향이 없다. 나머지(`rules-of-hooks`,
  `exhaustive-deps`, `refs`, `set-state-in-effect`, `immutability`)는 오류다
- `refs`·`set-state-in-effect` 는 "최신 값 ref"·"입력이 바뀌면 파생 상태를 효과로 맞춘다" 같은 이 코드베이스의 관용구를 짚는다. 새로 걸리면 먼저
  고칠 수 있는지 보고, 의도한 것이면 이유를 적어 그 줄만 연다
- 대상은 `src build e2e tests scripts` 와 루트 설정 파일이다(`package.json` 의 `lint`). 생성물(`dist`·`coverage`·`tests/fixtures/generated`)은 뺀다

### 새 도구에 테스트 붙이기

- 순수 로직 → 소스 옆에 `*.test.ts` (Vitest 가 `src/**/*.test.ts` 와 `build/**/*.test.ts` 를 줍는다)
- 화면 흐름 → `e2e/{도구id}.spec.ts`, 터치·좁은 화면 전용은 `e2e/{도구id}.mobile.spec.ts`
  (파일명으로 desktop / mobile 프로젝트가 갈린다). 좁은 화면 넘침은 `e2e/routes.mobile.spec.ts` 의 `PATHS` 에 주소를 더한다
- 픽스처가 필요하면 `tests/fixtures/` 에 생성기를 두고 `e2e/global-setup.ts` 를 만들어 `playwright.config.ts` 의 `globalSetup` 에 건다
- **첫 도구를 더하는 PR** 은 빈 상태를 보는 `e2e/empty.spec.ts` 를 지우고 도구 목록(그룹·순서·카드)을 보는 테스트로 바꾼다

## 새 도구 추가하기

1. `src/tools/{도구id}/` 폴더를 만들고 화면 컴포넌트를 default export 한다.
   도구 전용 스타일은 같은 폴더의 `styles.css` 에 두고 컴포넌트에서 import 한다.
2. `src/pages/headers.ts` 에 제목·설명을 더하고, 화면 맨 위에 `<ToolHeader {...HEADERS['{도구id}']} actions=… />` 를 둔다.
   `actions` 에 넣은 버튼이 우측 상단에 배치된다.
3. `src/tools/registry.tsx` 의 `tools` 배열에 한 줄 추가한다(`Component` 는 `lazy` 로).
   `group`(`TOOL_GROUPS` 의 id)은 필수이고, 같은 그룹 도구끼리 붙여서 적는다 — 화면 순서가 배열 순서를 따른다.
   새 그룹이 필요하면 `src/pages/meta.ts` 의 `ToolGroupId` 와 `TOOL_GROUPS` 에 추가한다. 사이드바·홈 카드가 자동으로 따라온다.
4. `src/pages/meta.ts` 의 `TOOL_PAGES` 에 같은 순서로 `toolPage(id, 그룹, 이름, title, description)` 을 더한다. title 은 사람들이 찾는 말로,
   주소마다 다르게 쓰고 과장하지 않는다. 주소 `/tool/{id}`, 정적 HTML, 미리 저장 목록이 여기서 나온다.
   한 도구 안에 주소가 따로 있는 탭이 필요하면 `TAB_PAGES` 에 `{ id, tab, path, title, description }` 을 더한다.
5. `src/pages/guides.ts` 에 사용법 2-3줄과 자주 묻는 질문 2-4개를 쓴다. README·코드에 있는 사실만 쓰고, 바뀔 수 있는
   요율·금액은 constants 에서 끼워 넣는다. registry 와 어긋나거나 빠지면 `src/pages/meta.test.ts` 가 실패한다.

버튼·패널·배지·배너는 `src/styles/base.css` 에 있으니 그대로 쓴다. 여러 도구가 함께 쓸 2열 레이아웃·드롭존·미리보기 틀 같은
조각은 아직 없고, 처음 필요한 도구의 PR 에서 `base.css` 에 더한다. 드롭존은 `div` 가 아니라
`button` 으로 쓴다 — `div` 면 Tab 으로 닿지 않아 마우스 없이는 파일을 넣을 수 없다. 도구 CSS 는 그 도구를
열 때만 로드되므로, 공용 조각을 도구 폴더에 두면 다른 도구에서 깨진다.

**한 번 로드된 도구 CSS 는 다른 도구로 옮겨도 문서에 남는다.** 그래서 도구 CSS 에서 공용
클래스(`.panel` 등)를 건드릴 때는 반드시 그 도구의 최상위 클래스 아래로 범위를 잡는다
(예: `.qr-tool .panel`). 범위 없이 쓰면 그 도구를 한 번 연 뒤부터 다른 도구 화면이 바뀐다.

색은 반드시 `var(--accent)` 같은 토큰으로 쓴다. 하드코딩하면 다크 모드에서 깨진다.

### 화면을 떠나도 계속 돌아야 하는 도구 (`keepAlive`)

타이머처럼 다른 도구로 옮겨도 멈추면 안 되는 도구는 registry 에 `keepAlive: true` 를 켠다. 껍데기는 한 번 연
keepAlive 도구를 언마운트하지 않고 `hidden` 으로 숨겨 살려 둔다(같은 자리·같은 key — 다시 마운트되면 상태·Worker·오디오가 끊긴다).
열기 전에는 마운트하지 않아 lazy 는 그대로다. 기본이 꺼져 있는 이유는 숨은 도구도 메모리·CPU 를 쓰고 전역 이벤트를 붙들기 때문이다.

- 켜는 도구는 `useToolActive()` 로 지금 보이는지 확인해, 보이지 않을 때 **전역 키 단축키·포커스·스크롤 이동을 꺼야 한다**
  (다른 도구에서 친 Space 를 가로채면 안 된다)
- `setToolStatus(id, …)` 로 사이드바 배지와, 그 도구가 보이지 않을 때 뜨는 화면 알림(확인·보러 가기)을 낸다
- `restore?: () => boolean` 은 새로고침 직후 뒤에서 바로 띄워야 할 저장된 일이 있는지 알려 준다. 껍데기 청크에 들어가므로
  가볍게 — 저장소만 읽는 작은 모듈로 두고 도구 본체를 import 하지 않는다

여러 도구가 함께 쓰는 코드는 `src/shared/` 에 둔다. 무작위가 결과를 정하는 도구는 `Math.random` 대신 `crypto` 난수를 쓰고,
결과를 **먼저** 정한 뒤 연출을 얹는다 — 연출이 확률에 끼어들지 않게.

## PR 로 기능 더하기

- 원격은 GitHub `hee-develop/arca`(공개). `main` 에 직접 푸시하지 않는다.
- 기능 하나에 브랜치 하나(`feat/...`, `fix/...` 등)를 만들고 PR 로 올린다. 본문은 PR 틀을 채운다.
- PR 과 `main` 푸시에서 CI(`.github/workflows/qa.yml`)가 Ubuntu 에서 `npm run qa` 를 돌린다. 실패하면 Actions 실행의
  `playwright-report` 산출물에서 보고서와 trace 를 받는다.
- CI 가 통과하고 사람이 직접 확인한 뒤 squash merge 한다.

---

# 앱: 설치·오프라인 (PWA)

상단바의 `오프라인·설치`(`/offline`)에서 설치하고 오프라인 상태를 본다. 의존성을 늘리지 않으려고 서비스 워커는
손으로 쓰고(`build/sw.template.js`), 빌드 때 작은 Vite 플러그인(`build/pwa-plugin.ts`)이 저장할 목록을 채워 `dist/sw.js` 로 낸다.

## 설치

- Chrome·Edge·안드로이드: 브라우저가 설치 조건을 갖추면 보내는 `beforeinstallprompt` 를 붙잡아 두고, 상단바와
  오프라인·설치 화면에 `앱 설치` 버튼을 띄운다. 이 이벤트는 페이지가 뜨자마자 한 번만 오므로 `main.tsx` 에서
  React 가 그리기 전에 `startPwa()` 로 받는다. 한 번 쓰면(설치하든 닫든) 버튼은 사라진다
- iPhone·iPad: 웹에서 설치 창을 띄울 수 없다. 상단바의 `앱 설치` 가 오프라인·설치 화면의 "공유 → 홈 화면에 추가" 안내로
  데려간다. 맥 UA 를 쓰는 iPadOS 는 터치 지점 수로 가린다
- 설치된 앱(`display-mode: standalone`)으로 열리면 `설치됨` 만 보이고 버튼은 숨는다
- 아이콘: `npm run icons` 가 `public/favicon.svg` 에서 5개 PNG 를 다시 뽑는다. 둥근 타일 버전은
  `favicon-96.png`(96)·`icon-192.png`(192)·`icon-512.png`(512, `any`), 풀블리드 정사각 버전(클립 반경 0, `#arca-rim` 제거)은
  `apple-touch-icon.png`(180)·`icon-maskable-512.png`(512, `maskable`)다

## 오프라인: 자동으로 저장되는 것

서비스 워커가 설치될 때 `arca-shell-{버전}` 캐시에 **앱 화면과 가벼운 파일 전부**를 받아 둔다. 주소마다의 HTML, 껍데기 청크,
public 의 아이콘·매니페스트, 그리고 무겁지 않은 모든 도구 청크·CSS 다. 그래서 무거운 라이브러리가 없는 도구는 한 번도
열지 않았어도 오프라인에서 열린다.

- **무거운 파일**: 껍데기가 정적으로 쓰지 않으면서 150KB 를 넘는 파일. 이것들은 미리 받지 않는다
- 페이지 HTML 은 확장자 없는 주소(`tool/{id}`)로 저장한다. `.html` 로 받으면 Cloudflare 가 넘긴(redirected) 응답이 저장돼
  이동 요청에 쓸 수 없다. HTML 만 바뀌어도 버전이 바뀐다
- 이동 요청은 쿼리와 끝 슬래시를 뗀 주소로 저장된 페이지를 찾는다. 없으면 네트워크로 보내고(없는 주소는 온라인에서 404),
  네트워크도 안 되면 홈 문서를 준다
- `_headers`·`_redirects`·`404.html`·`sitemap.xml`·`robots.txt`·`og.png` 는 저장하지 않는다. **Cloudflare 는 `_headers` 를
  주지 않아 하나라도 섞이면 `cache.addAll` 이 통째로 실패한다**(`pwa-plan.test.ts` 가 고정)
- 예전 버전의 서비스 워커(모든 이동에 옛 `index.html`)가 있는 브라우저가 새 주소로 오면 옛 홈 화면이 먼저 뜬다. 새 워커가
  받아지면 "새 버전" 알림이 뜨고, 새로고침을 누르면 그 주소의 화면이 된다(옛 빌드와 새 빌드를 바꿔 가며 확인)
- 그 밖의 요청은 저장된 것이 있으면 그것을, 없으면 네트워크로 보낸다. 보는 대로 아무 응답이나 캐시하지 않는다
- 저장된 응답은 `ignoreVary` 로 찾는다. 미리보기 서버가 `Vary: Origin` 을 붙이는데 모듈 스크립트 요청에는 Origin 이 있어,
  Vary 를 따지면 저장한 청크가 하나도 맞지 않는다(처음 만들 때 오프라인에서 화면이 안 떠서 찾았다)
- 서비스 워커는 빌드에서만 등록한다(`import.meta.env.PROD`). `npm run dev` 에는 없다

## 오프라인용으로 받기: 고르는 것

무거운 파일을 쓰는 도구는 오프라인·설치 화면에서 **모두 받기** 또는 **도구별 받기**로 받아 둔다. 목록은 빌드가 낸
`offline-packs.json` 이다 — 플러그인이 도구마다 lazy 청크에서 출발해 정적·동적 import, CSS, 자산을 따라가며 닿는 무거운 파일을
모은다(껍데기 청크에서는 멈춘다. 도구 청크가 React 때문에 껍데기를 import 하므로, 거기서 더 가면 모든 도구로 번진다).
그런 도구가 하나도 없으면 받기 영역은 보이지 않는다. 받는 이유를 알기 어려운 도구는 `OfflinePage.tsx` 의 `PACK_NOTE` 에 한 줄 적는다.

- `?url` 로 가져오는 자산(Worker 스크립트 등)도 팩에 넣는다. Vite 8 은 이것을 URL 만 내보내는 작은 청크로 감싸고 그 청크의
  `importedAssets` 에 워커를 적는다. 이 메타데이터가 빠지는 날을 대비해 청크 코드에 적힌 자산 파일 이름도 의존으로 친다
- 받은 파일은 `arca-packs` 캐시에 URL 그대로 둔다. 페이지가 Cache API 로 직접 받아 넣고(바이트 진행률 표시), 서비스 워커는
  앱 화면 캐시 다음으로 여기서 찾아 준다. 고른 도구는 `localStorage` 의 `arca.offline.tools` 에 남는다
- **함께 쓰는 파일**: 두 도구가 같은 라이브러리를 쓰면 하나를 받아 두었을 때 다른 쪽 줄의 "추가" 크기가 줄어든다. 지울 때는 **고른 도구 전체가 쓰는 파일 바깥만** 지운다(`planPacks`, 단위 테스트로 고정)
- 앱을 열 때 온라인이고 고른 도구나 저장된 파일이 있으면 맞춘다: 새 빌드로 이름(해시)이 바뀐 파일은 받고, 목록에 없는 옛 파일은
  지운다. 고른 것도 저장된 것도 없으면 아무 요청도 하지 않는다. 실패해도 앱에는 영향이 없다
- 받을 때 `navigator.storage.persist()` 를 부탁한다(브라우저가 거절해도 받기는 된다)
- 받아 두지 않은 도구를 오프라인에서 열면 `ErrorBoundary` 가 "이 도구는 오프라인용으로 받아 두지 않았습니다" 와 함께
  오프라인·설치로 가는 링크를 준다. 목록에 없는 가벼운 도구가 실패하면 원래 안내(연결 확인)를 그대로 쓴다

### 업데이트

버전은 저장할 파일들의 이름·내용과 서비스 워커 코드로 만든 해시다. 무엇이든 바뀌면 sw.js 가 바뀌어 브라우저가 새 워커를
받아 둔다. 새 워커는 **스스로 자리를 잡지 않는다**(`skipWaiting` 을 자동으로 하지 않음). 대신 상단바 아래에
"새 버전이 있습니다 · 새로고침" 을 띄우고, 누를 때만 넘어가 새로고침한다 — 도구에 쓰던 글·올려 둔 파일이 있을 수 있어서다.
넘어가면 옛 `arca-shell-*` 캐시는 지운다. 탭을 오래 열어 둔 사람을 위해 화면을 다시 볼 때 한 시간에 한 번 업데이트를 확인한다.

### 테스트

`e2e/pwa.spec.ts` 가 매니페스트·아이콘, 서비스 워커 등록·제어, 오프라인 새로고침(홈과 한 번도 열지 않은 화면),
설치 버튼(가짜 `beforeinstallprompt`)·iOS 안내·설치됨, 새 버전 알림을 본다. 오프라인용으로 받기의 계산은
`src/shell/offline.test.ts`·`build/pwa-plan.test.ts` 가 가짜 목록으로 본다. 받기·지우기·앱을 열 때 맞추기의 E2E 는 무거운
라이브러리를 쓰는 첫 도구의 PR 에서 더한다. 기대 파일은 청크 이름에 묶지 않고 빌드가 낸 `offline-packs.json` 에서 읽는다.

새 버전은 서비스 워커 스크립트 요청을 Playwright 로 가로챌 수 없어 같은 scope 에 주소만 다른 스크립트(`/sw.js?next`)를 등록해 흉내 낸다.

서비스 워커는 모든 E2E 테스트에서 페이지를 맡는다. `page.route` 로 청크를 막는 테스트(shell 의 "청크를 받지 못할 때")는
서비스 워커가 응답하면 막기가 빗나갈 수 있어 `test.use({ serviceWorkers: 'block' })` 로 끈다.

## 한계

- iOS 는 홈 화면에 추가하지 않은 사이트의 저장소를 오래 안 쓰면 지울 수 있다. 오프라인으로 꼭 써야 하면 홈 화면에 추가하는 편이 낫다
- Firefox(데스크톱)·Safari(맥)는 `beforeinstallprompt` 가 없어 설치 버튼이 뜨지 않는다. 오프라인 저장은 된다
- 받는 도중 탭을 닫으면 받던 파일 하나는 버려지고, 다음에 앱을 열 때(온라인) 이어서 받는다

---

# 주소와 검색 노출

| 화면 | 주소 |
|---|---|
| 홈 | `/` |
| 소개 | `/about` |
| 도구 | `/tool/{id}` |
| 도구의 추가 탭 | `/tool/{id}/{tab}` |
| 오프라인·설치 | `/offline` |

- 상태는 `location.pathname` 이다(`src/shell/useRoute.ts`, 해석은 `src/pages/meta.ts` 의 `parse`). 화면의 링크는 진짜 `<a href>`
  이고, 클릭 가로채기는 한 곳이다(왼쪽 버튼·보조키 없음·같은 출처·`target`/`download` 없음·앱이 아는 주소). **화면 안에서 문서를
  새로 불러오면 뒤에서 도는(keepAlive) 도구가 끊긴다.** 새 화면은 맨 위에서 시작하고(같은 도구의 탭 사이는 스크롤 유지), 뒤로 가기는 브라우저 복원에 맡긴다
- 끝 슬래시·`.html` 은 정규 주소로 바꾼다. 예전 주소 `#/`·`#/tool/{id}`·`#/offline` 은 쿼리를 남긴 채 새 주소로 바꾼다.
  모르는 주소는 "없는 화면입니다" 다
- 빌드는 주소마다 HTML 을 낸다(`offline.html`, `tool/{id}.html`, `404.html` 등). 각 HTML 에 title·description·Open Graph 와, 앱이 뜨기
  전(또는 JS 를 끈 때)에 보이는 본문이 있다. 본문은 화면과 같은 원본(`src/pages/`)이라 글이 갈라지지 않는다(E2E 가 견준다)
- `/offline` 과 404 는 `noindex` 이고 사이트맵에 없다
- 테스트: `src/pages/meta.test.ts`, `build/pages.test.ts`, `e2e/routes.spec.ts`, `e2e/routes.mobile.spec.ts`

# 배포 (Cloudflare Pages)

| 설정 | 값 |
|---|---|
| 빌드 명령 | `npm run build` |
| 출력 폴더 | `dist` |
| 환경변수 | `SITE_URL` — 도메인이 정해진 뒤 `https://도메인` (경로 없이) |

- `SITE_URL` 이 없으면 canonical·`og:url`·`og:image`·`sitemap.xml`·robots 의 Sitemap 줄 없이 빌드한다(경고 한 줄).
  https 가 아니거나 경로·쿼리가 있으면 빌드가 실패한다
- Cloudflare Pages 는 `x.html` 을 `/x` 로 주고 `/x.html` 은 `/x` 로 넘기며, 최상위 `404.html` 이 있으면 없는 주소에 그것을 준다
  ([Serving Pages](https://developers.cloudflare.com/pages/configuration/serving-pages/)). `404.html` 이 없으면 모든 주소가 홈이 된다
- 캐시와 보안 헤더는 `public/_headers` 다. `/assets/*` 1년 immutable, `/sw.js`·`/offline-packs.json` no-cache, `nosniff`·`Referrer-Policy`.
  `_headers` 파일 자체는 주어지지 않는다([Headers](https://developers.cloudflare.com/pages/configuration/headers/)). CSP 는 아직 없다
- 도메인을 정한 뒤 할 일: `SITE_URL` 을 넣고 다시 배포 → 주소 몇 개의 canonical 과 `/sitemap.xml` 확인 → 검색 콘솔(구글·네이버)에
  사이트를 등록하고 사이트맵 제출
- 첫 배포에서 확인할 것: `vite preview` 는 위 규칙을 흉내 낸 것이다. 넘김 상태 코드와 끝 슬래시(`/offline/`) 처리, `x.html` 과
  `x/` 폴더가 함께 있을 때(탭이 있는 도구) `/x` 응답은 공식 문서에 없어 실제 배포에서 확인한다

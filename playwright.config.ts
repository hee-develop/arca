import { defineConfig, devices } from '@playwright/test'

/**
 * E2E 전용 포트. 사람이 `npm run preview`(5190)로 띄워 둔 서버와 겹치지 않게 따로 둔다.
 * 같은 포트를 쓰면 Playwright 가 떠 있는 서버를 재사용해, 고친 코드를 빌드하지 않은 채
 * 옛 dist 로 E2E 를 통과시킨다(실제로 일어났다).
 */
const PORT = 5191
const baseURL = `http://localhost:${PORT}`

/**
 * WebKit(Safari 엔진)은 전부 돌리지 않고 `@core` 태그를 단 테스트만 돌린다. 파일 목록을 따로 들고 있으면 새 도구가
 * 생겨도 빠지는데, 태그는 테스트 옆에 붙어 있어 지우거나 고칠 때 함께 보인다. 전체를 돌리지 않는 이유는 시간이다 —
 * Safari 에서 갈리는 것은 이미지 디코딩·캔버스·Intl·서비스 워커 같은 브라우저 의존 경로이지 계산 규칙이 아니다.
 */
const CORE = /@core/

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // CI 에서만 막으면 로컬에서 `test.only` 를 남긴 채 커밋해도 나머지가 조용히 건너뛰어진 채 통과한다.
  // 언제든 `.only` 가 있으면 실패시킨다
  forbidOnly: true,
  // CI 에서는 실패했을 때 올려 볼 수 있게 HTML 보고서(playwright-report/)도 남긴다
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'desktop',
      testIgnore: '**/*.mobile.spec.ts',
      use: { browserName: 'chromium', viewport: { width: 1440, height: 940 } },
    },
    {
      name: 'mobile',
      testMatch: '**/*.mobile.spec.ts',
      use: {
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      },
    },
    {
      name: 'webkit',
      testIgnore: '**/*.mobile.spec.ts',
      grep: CORE,
      use: { browserName: 'webkit', viewport: { width: 1440, height: 940 } },
    },
    {
      // 아이폰 Safari 에 가까운 환경(UA·터치·isMobile). 뷰포트는 chromium 모바일 프로젝트와 같은 390x844 로 맞춘다 —
      // 프리셋의 664 높이(주소창을 뺀 값)는 "엔진 차이"가 아니라 "화면 높이 차이"를 섞어, 같은 테스트가 엔진 때문인지
      // 높이 때문인지 가릴 수 없게 한다
      name: 'webkit-mobile',
      testMatch: '**/*.mobile.spec.ts',
      grep: CORE,
      use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } },
    },
  ],
  // 개발 서버가 아니라 실제 빌드 결과를 검증한다. 매번 새로 빌드하고, 포트에 이미 무언가
  // 떠 있으면 재사용하지 않고 실패한다 — 조용히 옛 결과물로 통과하는 것보다 시끄럽게 깨지는 편이 낫다
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
})

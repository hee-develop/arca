import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // 분석 로직은 순수 계산이라 DOM 없이 돈다. E2E 가 브라우저 쪽을 맡는다.
    environment: 'node',
    // Vitest 기본값은 CI 가 아닐 때 `.only` 를 허용한다. 남겨 둔 `.only` 가 나머지 테스트를 조용히
    // 건너뛰며 통과하는 것을 막으려고 항상 실패시킨다
    allowOnly: false,
    include: ['src/**/*.test.ts', 'build/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      // 단위 테스트가 닿는 곳만이 아니라 앱 코드 전체를 분모에 넣는다 — 한 번도 불리지 않은 파일이 0% 로 드러나게.
      // 화면(.tsx)은 E2E 가 맡으므로 단위 숫자는 낮게 나오는 게 정상이다. 문턱값(threshold)은 두지 않는다: 이 숫자는 목표가 아니라 지도다
      include: ['src/**/*.{ts,tsx}', 'build/**/*.ts'],
      exclude: ['**/*.test.ts', '**/*.d.ts'],
      reporter: ['text-summary', 'html', 'json-summary'],
      reportsDirectory: 'coverage',
    },
  },
})

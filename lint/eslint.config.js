// 설정 본문. 루트의 eslint.config.js 가 이것을 그대로 내보낸다.
// 이 파일이 lint/ 안에 있는 이유: typescript-eslint 는 런타임에 `typescript` 의 JS API(createSourceFile 등)를 쓰는데,
// TypeScript 7(네이티브 포트, 루트가 tsc 로 쓴다)에는 그 API 가 없고 typescript-eslint 의 peer 범위도 <6.1 이다.
// 그래서 ESLint 도구 일체를 TS 6 과 함께 lint/ 에 따로 설치한다(lint/package.json). 루트와 섞이면
// ts-api-utils 같은 보조 패키지가 루트의 TS 7 을 잡아 "Cannot read properties of undefined" 로 죽는다.
// TS 7 이 JS API 를 되살리고 typescript-eslint 가 따라오면 lint/ 를 걷어내고 루트 devDependencies 로 옮긴다.
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import tseslint from 'typescript-eslint'
import { defineConfig } from 'eslint/config'

export default defineConfig(
  { ignores: ['dist/**', 'coverage/**', 'test-results/**', 'playwright-report/**', 'tests/fixtures/generated/**', 'lint/**'] },

  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,

  {
    // 앱 코드는 브라우저에서 돈다. 나머지(빌드·E2E·설정·스크립트)는 Node 에서 돈다
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // 서비스 워커 원본은 .js 지만 ServiceWorkerGlobalScope 에서 돈다
    files: ['build/sw.template.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  {
    // exhaustive-deps 는 경고가 아니라 오류로 둔다 — 의존 배열 누락은 오래된 값을 쓰는 버그로 이어진다
    rules: {
      'react-hooks/exhaustive-deps': 'error',
      // React Compiler 를 쓰지 않는 코드베이스라 "컴파일러가 이 메모이제이션을 보존하지 못한다"는 지적은 실제 동작에 영향이 없다.
      // 컴파일러를 도입할 때 오류로 올리고, 그 전에는 경고로만 알린다
      'react-hooks/preserve-manual-memoization': 'warn',
    },
  },
)

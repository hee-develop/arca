/**
 * docs/test-cases.md 를 러너의 테스트 목록에서 만든다. `npm run test-cases` 로 쓰고, `npm run test-cases:check`(--check)는
 * 낡았는지만 본다. 목록만 받으므로 테스트를 실행하거나 빌드를 띄우지 않는다. 변환 규칙은 build/test-cases.ts 에 있다
 * (Node 22.18 이상의 타입 제거 실행으로 불러온다).
 */
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { e2eCases, nextDocument, render, unitCases } from '../build/test-cases.ts'

const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '')
const docs = `${root}/docs`
const output = `${docs}/test-cases.md`
const check = process.argv.includes('--check')

// JSON 을 파일로 돌리는 환경변수가 걸려 있으면 표준 출력이 비므로 뺀다
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('PLAYWRIGHT_JSON_')))
const list = (...args) =>
  JSON.parse(execFileSync(process.execPath, args, { cwd: root, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }))

// Vitest 5 의 `list` 는 기본이 소스를 정적으로 읽는 방식이라 it.each·템플릿 제목이 `%i`·`${n}` 그대로 나오고 건수도
// 적게 나온다(908건이 613건). 실제로 수집하게 끈다 — 파일을 불러와 제목을 만들 뿐 테스트 본문은 돌지 않는다
const vitest = list('node_modules/vitest/vitest.mjs', 'list', '--json', '--staticParse=false')
const playwright = list('node_modules/@playwright/test/cli.js', 'test', '--list', '--reporter=json')
const { expected, skipped, unexpected, flaky } = playwright.stats

const body = render(unitCases(vitest, root), e2eCases(playwright, root), {
  unit: vitest.length,
  e2eRuns: expected + skipped + unexpected + flaky,
})
const existing = existsSync(output) ? readFileSync(output, 'utf8') : undefined
const next = nextDocument(existing, body)

if (check) {
  if (next !== existing) {
    console.error('docs/test-cases.md 가 낡았습니다. `npm run test-cases` 로 갱신한 뒤 다시 확인해 주세요')
    process.exit(1)
  }
  console.log('docs/test-cases.md 는 최신입니다')
} else {
  mkdirSync(docs, { recursive: true })
  writeFileSync(output, next)
  console.log(next === existing ? 'docs/test-cases.md 는 바뀐 것이 없습니다' : 'docs/test-cases.md 를 갱신했습니다')
}

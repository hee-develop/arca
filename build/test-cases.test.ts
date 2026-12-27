import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { TOOL_PAGES, toolPage } from '../src/pages/meta.ts'
import {
  COMMON,
  END,
  START,
  e2eCases,
  escapeMarkdown,
  nextDocument,
  ownerOf,
  render,
  unitCases,
  type PlaywrightReport,
} from './test-cases.ts'

const ROOT = '/repo'

// 실제 도구 목록에 기대지 않도록 이 파일 안에서만 도구 목록을 갈아 끼운다
const realTools = [...TOOL_PAGES]
beforeAll(() => {
  TOOL_PAGES.splice(0, Infinity, toolPage('wheel', 'pick', '돌림판', '돌림판', '돌림판'))
})
afterAll(() => {
  TOOL_PAGES.splice(0, Infinity, ...realTools)
})
const spec = (title: string, line: number, ...projects: string[]) => ({
  title,
  line,
  column: 1,
  tests: projects.map((projectName) => ({ projectName })),
})
const report = (suites: PlaywrightReport['suites']): PlaywrightReport => ({
  config: { rootDir: '/repo/e2e' },
  suites,
  errors: [],
  stats: { expected: 0, skipped: 0, unexpected: 0, flaky: 0 },
})

describe('unitCases', () => {
  it('파일끼리는 경로 순으로, 파일 안에서는 선언 순서 그대로 둔다', () => {
    const cases = unitCases(
      [
        { file: '/repo/src/b.test.ts', name: '둘' },
        { file: '/repo/src/a.test.ts', name: '묶음 > 나' },
        { file: '/repo/src/a.test.ts', name: '묶음 > 가' },
      ],
      ROOT,
    )
    expect(cases).toEqual([
      { file: 'src/a.test.ts', titles: ['묶음', '나'] },
      { file: 'src/a.test.ts', titles: ['묶음', '가'] },
      { file: 'src/b.test.ts', titles: ['둘'] },
    ])
  })
})

describe('e2eCases', () => {
  it('같은 테스트가 여러 프로젝트에서 돌면 한 줄로 합치고 프로젝트를 정한 순서로 둔다', () => {
    const suite = (...specs: ReturnType<typeof spec>[]) => ({ title: 'a.spec.ts', file: 'a.spec.ts', specs })
    const cases = e2eCases(
      report([suite(spec('둘째', 9, 'desktop'), spec('첫째', 3, 'webkit')), suite(spec('첫째', 3, 'desktop'))]),
      ROOT,
    )
    expect(cases).toEqual([
      { file: 'e2e/a.spec.ts', titles: ['첫째'], projects: ['desktop', 'webkit'] },
      { file: 'e2e/a.spec.ts', titles: ['둘째'], projects: ['desktop'] },
    ])
  })

  it('describe 는 제목 계층이 되고, 파일 이름 suite 는 빠진다', () => {
    const cases = e2eCases(
      report([
        {
          title: 'a.spec.ts',
          file: 'a.spec.ts',
          suites: [{ title: '묶음', file: 'a.spec.ts', specs: [spec('하나', 5, 'mobile')] }],
        },
      ]),
      ROOT,
    )
    expect(cases.map((c) => c.titles)).toEqual([['묶음', '하나']])
  })

  it('러너가 오류를 냈으면 일부만 적지 않고 던진다', () => {
    expect(() => e2eCases({ ...report([]), errors: [{ message: '깨진 파일' }] }, ROOT)).toThrow(/깨진 파일/)
  })
})

describe('ownerOf', () => {
  it.each([
    ['src/tools/wheel/lib/wheel.test.ts', 'wheel'],
    ['e2e/wheel.spec.ts', 'wheel'],
    ['e2e/wheel.mobile.spec.ts', 'wheel'],
    ['src/tools/registry.test.ts', COMMON],
    ['src/shared/random.test.ts', COMMON],
    ['e2e/keepalive.spec.ts', COMMON],
    ['e2e/brand-new.spec.ts', COMMON],
    ['src/tools/unknown/x.test.ts', COMMON],
  ])('%s → %s', (file, owner) => expect(ownerOf(file)).toBe(owner))
})

describe('escapeMarkdown', () => {
  it('마크다운에서 깨지는 글자와 제어 문자를 눈에 보이게 둔다', () => {
    expect(escapeMarkdown('a*b_c<d>|e~f`g[h]&i')).toBe('a\\*b\\_c\\<d\\>\\|e\\~f\\`g\\[h\\]\\&i')
    expect(escapeMarkdown('줄\n바꿈')).toBe('줄\\\\n바꿈')
    expect(escapeMarkdown('# 머리')).toBe('\\# 머리')
    expect(escapeMarkdown('1. 첫째')).toBe('1\\. 첫째')
    expect(escapeMarkdown('2026. 1월')).toBe('2026\\. 1월')
  })
})

describe('render', () => {
  const unit = unitCases(
    [
      { file: '/repo/src/tools/wheel/a.test.ts', name: '묶음 > 하나' },
      { file: '/repo/src/tools/wheel/a.test.ts', name: '묶음 > 하나' },
      { file: '/repo/src/shared/new.test.ts', name: '새 파일' },
    ],
    ROOT,
  )
  const e2e = [
    { file: 'e2e/wheel.spec.ts', titles: ['돌린다'], projects: ['desktop', 'webkit'] },
    { file: 'e2e/brand-new.spec.ts', titles: ['새 흐름'], projects: ['mobile'] },
  ]
  let body: string
  beforeAll(() => {
    body = render(unit, e2e, { unit: 3, e2eRuns: 3 })
  })

  it('도구별 건수는 고유 건수와 실행 건수를 나눠 적는다', () => {
    expect(body).toContain('| 돌림판 | 2건 | 1건 (실행 2) |')
    expect(body).toContain('| 공통 | 1건 | 1건 (실행 1) |')
    expect(body).toContain('| 합계 | 3건 | 2건 (실행 3) |')
  })

  it('파일 → describe → 제목 계층으로, 같은 제목의 케이스도 빠짐없이 적는다', () => {
    expect(body).toContain('- `src/tools/wheel/a.test.ts`\n  - 묶음\n    - 하나\n    - 하나\n')
    expect(body).toContain('  - 돌린다 (크로뮴, WebKit)')
  })

  it('어느 도구에도 속하지 않는 파일은 공통에 적는다', () => {
    const common = body.slice(body.indexOf('\n## 공통'))
    expect(common).toContain('- `src/shared/new.test.ts`')
    expect(common).toContain('- `e2e/brand-new.spec.ts`\n  - 새 흐름 (모바일)')
  })

  it('도구가 없는 그룹은 제목도 적지 않는다', () => {
    expect(body).toContain('\n## 뽑기·추첨')
    expect(body).not.toContain('\n## 이미지')
  })

  it('러너의 합계와 다르면 던진다', () => {
    expect(() => render(unit, e2e, { unit: 4, e2eRuns: 3 })).toThrow(/합계/)
    expect(() => render(unit, e2e, { unit: 3, e2eRuns: 4 })).toThrow(/합계/)
  })
})

describe('nextDocument', () => {
  it('파일이 없으면 점검 결과 자리를 표식 앞에 두고 새로 만든다', () => {
    const doc = nextDocument(undefined, '목록')
    expect(doc).toBe(`# 테스트 케이스\n\n## 점검 결과\n\n작성 예정\n\n${START}\n\n목록\n\n${END}\n`)
  })

  it('표식 바깥은 그대로 두고 사이만 바꾼다', () => {
    const before = `사람이 쓴 글 $& $1\n${START}\n옛 목록\n${END}\n뒤에 쓴 글\n`
    expect(nextDocument(before, '새 목록 $&')).toBe(
      `사람이 쓴 글 $& $1\n${START}\n\n새 목록 $&\n\n${END}\n뒤에 쓴 글\n`,
    )
  })

  it.each([
    ['표식이 없음', '글만 있는 문서'],
    ['빈 파일', ''],
    ['끝 표식이 없음', START],
    ['순서가 뒤집힘', `${END}\n${START}`],
    ['표식이 두 번', `${START}\n${END}\n${START}\n${END}`],
  ])('%s 이면 덮어쓰지 않고 던진다', (_name, doc) => {
    expect(() => nextDocument(doc, '목록')).toThrow(/표식/)
  })
})

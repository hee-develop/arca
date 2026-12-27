/**
 * docs/test-cases.md 를 만드는 순수 변환. 러너가 낸 목록(JSON)을 받아 문서 글을 돌려준다 — 러너 실행과 파일 쓰기는
 * scripts/test-cases.mjs 가 한다. Node 의 타입 제거 실행으로 그대로 불러오므로 지워지는 타입 문법만 쓴다.
 * 줄 번호·시간처럼 테스트가 그대로여도 바뀌는 값은 넣지 않는다(문서의 diff 가 곧 테스트의 변경이 되게).
 */
import { TOOL_GROUPS, TOOL_PAGES } from '../src/pages/meta.ts'

export const START = '<!-- 자동 생성 시작 -->'
export const END = '<!-- 자동 생성 끝 -->'

export type UnitCase = { file: string; titles: string[] }
export type E2eCase = UnitCase & { projects: string[] }

/** `vitest list --json` 의 한 항목 */
export type VitestItem = { name: string; file: string }

/** `playwright test --list --reporter=json` 에서 쓰는 부분 */
export type PlaywrightSuite = {
  title: string
  file: string
  suites?: PlaywrightSuite[]
  specs?: { title: string; line: number; column: number; tests: { projectName: string }[] }[]
}
export type PlaywrightReport = {
  config: { rootDir: string }
  suites: PlaywrightSuite[]
  errors: { message?: string }[]
  stats: { expected: number; skipped: number; unexpected: number; flaky: number }
}

/** 프로젝트 이름(playwright.config.ts) → 문서에 적는 이름. 이 순서로 적는다. 모르는 프로젝트는 이름 그대로 뒤에 붙는다 */
const PROJECTS: Record<string, string> = {
  desktop: '크로뮴',
  webkit: 'WebKit',
  mobile: '모바일',
  'webkit-mobile': '모바일 WebKit',
}

/** E2E 파일 이름이 도구 id 와 다른 곳. 여기에도 id 에도 없는 파일은 '공통' 으로 간다 */
const E2E_ALIASES: Record<string, string> = {}

export const COMMON = '공통'

const relative = (root: string, file: string) => (file.startsWith(`${root}/`) ? file.slice(root.length + 1) : file)

/** 로캘에 기대지 않는 비교 — 어느 컴퓨터에서 돌려도 순서가 같다 */
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export function unitCases(items: VitestItem[], root: string): UnitCase[] {
  // 파일 안의 순서는 선언 순서 그대로 두고 파일끼리만 정렬한다(sort 는 안정 정렬). 러너는 파일을 끝난 순서로 낼 수 있다
  return items
    .map((item) => ({ file: relative(root, item.file), titles: item.name.split(' > ') }))
    .sort((a, b) => compare(a.file, b.file))
}

export function e2eCases(report: PlaywrightReport, root: string): E2eCase[] {
  if (report.errors.length) throw new Error(`Playwright 목록에 오류가 있습니다: ${report.errors[0].message}`)
  const dir = relative(root, report.config.rootDir)
  const found = new Map<string, E2eCase & { line: number; column: number }>()
  const walk = (suite: PlaywrightSuite, describes: string[]) => {
    for (const spec of suite.specs ?? []) {
      const file = `${dir}/${suite.file}`
      const titles = [...describes, spec.title]
      const key = JSON.stringify([file, titles])
      const entry = found.get(key) ?? { file, titles, projects: [], line: spec.line, column: spec.column }
      entry.projects.push(...spec.tests.map((t) => t.projectName))
      found.set(key, entry)
    }
    for (const child of suite.suites ?? []) walk(child, [...describes, child.title])
  }
  // 맨 바깥 suite 는 파일이라 제목 계층에 넣지 않는다
  for (const suite of report.suites) walk(suite, [])
  const rank = (name: string) => {
    const i = Object.keys(PROJECTS).indexOf(name)
    return i < 0 ? Object.keys(PROJECTS).length : i
  }
  // 줄 번호는 순서를 정하는 데만 쓰고 내보내지 않는다
  return [...found.values()]
    .sort((a, b) => compare(a.file, b.file) || a.line - b.line || a.column - b.column)
    .map(({ file, titles, projects }) => ({
      file,
      titles,
      projects: projects.sort((a, b) => rank(a) - rank(b) || compare(a, b)),
    }))
}

/** 도구에 속하면 그 id, 아니면 COMMON */
export function ownerOf(file: string): string {
  const source = /^src\/tools\/([^/]+)\//.exec(file)?.[1]
  const spec = /^e2e\/(.+?)(?:\.mobile)?\.spec\.ts$/.exec(file)?.[1]
  const id = source ?? (spec && (E2E_ALIASES[spec] ?? spec))
  return TOOL_PAGES.some((t) => t.id === id) ? id! : COMMON
}

/** 테스트 제목을 마크다운에 그대로 보이게 한다. 줄바꿈 같은 제어 문자는 `\n` 처럼 눈에 보이게 바꾼다 */
export function escapeMarkdown(text: string): string {
  return (
    text
      // eslint-disable-next-line no-control-regex -- 제어 문자를 찾는 것이 목적이다
      .replace(/[\u0000-\u001f\u007f]/g, (c) => JSON.stringify(c).slice(1, -1))
      .replace(/[\\`*_[\]<>|~&]/g, '\\$&')
      // 목록 항목 맨 앞에서 제목·목록으로 읽히는 모양
      .replace(/^([#+-])/, '\\$1')
      .replace(/^(\d+)([.)])/, '$1\\$2')
  )
}

/** describe 는 이름으로 합치고, 케이스(잎)는 같은 제목이 또 나와도 합치지 않는다(건수와 줄 수가 맞게) */
type Node = { title: string; describe: boolean; suffix: string; children: Node[] }

/** 파일 → describe → 제목 계층의 중첩 목록 */
function tree(cases: (UnitCase | E2eCase)[]): string[] {
  const files = new Map<string, Node[]>()
  for (const c of cases) {
    let siblings = files.get(c.file)
    if (!siblings) files.set(c.file, (siblings = []))
    for (const title of c.titles.slice(0, -1)) {
      let node: Node | undefined = siblings.find((n) => n.describe && n.title === title)
      if (!node) siblings.push((node = { title, describe: true, suffix: '', children: [] }))
      siblings = node.children
    }
    const suffix = 'projects' in c ? ` (${c.projects.map((p) => PROJECTS[p] ?? p).join(', ')})` : ''
    siblings.push({ title: c.titles[c.titles.length - 1], describe: false, suffix, children: [] })
  }
  const lines = (nodes: Node[], depth: number): string[] =>
    nodes.flatMap((n) => [`${'  '.repeat(depth)}- ${escapeMarkdown(n.title)}${n.suffix}`, ...lines(n.children, depth + 1)])
  return [...files].flatMap(([file, nodes]) => [`- \`${file}\``, ...lines(nodes, 1)])
}

const runs = (cases: E2eCase[]) => cases.reduce((sum, c) => sum + c.projects.length, 0)

/** 표식 사이에 들어갈 글. 러너가 센 합계와 문서에 담긴 수가 다르면 던진다 */
export function render(unit: UnitCase[], e2e: E2eCase[], totals: { unit: number; e2eRuns: number }): string {
  if (unit.length !== totals.unit || runs(e2e) !== totals.e2eRuns)
    throw new Error(
      `목록의 합계가 러너와 다릅니다: 단위 ${unit.length}/${totals.unit}, E2E 실행 ${runs(e2e)}/${totals.e2eRuns}`,
    )

  const sections = [
    ...TOOL_GROUPS.map((group) => ({
      name: group.name,
      owners: TOOL_PAGES.filter((t) => t.group === group.id).map((t) => ({ id: t.id, name: t.name })),
    })).filter((s) => s.owners.length > 0),
    { name: COMMON, owners: [{ id: COMMON, name: COMMON }] },
  ]
  const of = (id: string) => ({
    unit: unit.filter((c) => ownerOf(c.file) === id),
    e2e: e2e.filter((c) => ownerOf(c.file) === id),
  })
  const count = (list: E2eCase[]) => `${list.length}건 (실행 ${runs(list)})`

  const lines = [
    '`npm run test-cases` 가 만듭니다. 이 표식 사이는 손으로 고치지 않습니다.',
    '',
    'E2E 의 "건"은 브라우저가 달라도 같은 테스트를 하나로 센 수이고, "실행"은 브라우저별로 따로 센 수입니다.',
    '',
    '## 도구별 건수',
    '',
    '| 도구 | 단위 | E2E |',
    '|---|---|---|',
    ...sections.flatMap((s) =>
      s.owners.map((o) => `| ${escapeMarkdown(o.name)} | ${of(o.id).unit.length}건 | ${count(of(o.id).e2e)} |`),
    ),
    `| 합계 | ${unit.length}건 | ${count(e2e)} |`,
  ]

  for (const section of sections) {
    lines.push('', `## ${section.name}`)
    for (const owner of section.owners) {
      const cases = of(owner.id)
      // '공통' 은 묶음 제목이 곧 이름이라 한 번 더 적지 않는다
      if (owner.id !== COMMON) lines.push('', `### ${escapeMarkdown(owner.name)}`)
      for (const [label, list, total] of [
        ['단위', cases.unit, `${cases.unit.length}건`],
        ['E2E', cases.e2e, count(cases.e2e)],
      ] as const) {
        lines.push('', `${owner.id === COMMON ? '###' : '####'} ${owner.id === COMMON ? `${COMMON} ` : ''}${label} - ${total}`, '')
        lines.push(...(list.length ? tree(list) : ['없음']))
      }
    }
  }
  return lines.join('\n')
}

const PREAMBLE = `# 테스트 케이스

## 점검 결과

작성 예정

`

/**
 * 새 문서 전체. 표식 바깥(사람이 쓰는 글)은 그대로 둔다. 파일이 없을 때(undefined)만 틀을 새로 만들고,
 * 있는 파일에 표식이 하나씩 순서대로 있지 않으면 덮어쓰지 않고 던진다.
 */
export function nextDocument(existing: string | undefined, body: string): string {
  const block = `${START}\n\n${body}\n\n${END}`
  if (existing === undefined) return `${PREAMBLE}${block}\n`
  const start = existing.indexOf(START)
  const end = existing.indexOf(END)
  const once = (mark: string) => existing.indexOf(mark) === existing.lastIndexOf(mark)
  if (start < 0 || end < start || !once(START) || !once(END))
    throw new Error(`docs/test-cases.md 에 "${START}" 와 "${END}" 표식이 하나씩 순서대로 있어야 합니다`)
  return existing.slice(0, start) + block + existing.slice(end + END.length)
}

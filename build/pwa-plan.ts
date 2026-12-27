/**
 * PWA 빌드 계획 — 번들 그래프에서 "서비스 워커가 미리 저장할 파일"과 "도구별로 골라 받는 무거운 파일"을 가른다.
 *
 * Vite 플러그인(pwa-plugin.ts)은 Rollup 번들을 이 모듈의 단순한 모양(BundleFile)으로 옮겨 넘기기만 한다.
 * 판단은 전부 여기 순수 함수에 있어서, 가짜 번들로 단위 테스트할 수 있다.
 */

export type BundleFile = {
  /** 사이트 루트 기준 경로(예: 'assets/pdf-C2c.js', 'index.html') */
  fileName: string
  /** 바이트(압축 전) */
  size: number
  kind: 'chunk' | 'asset'
  isEntry?: boolean
  /** 청크의 대표 모듈 경로. 도구 청크를 찾는 데 쓴다 */
  facadeModuleId?: string | null
  imports?: string[]
  dynamicImports?: string[]
  importedCss?: string[]
  importedAssets?: string[]
  /** 청크 코드. 메타데이터에 안 잡히는 자산 참조(`?url` 등)를 이름으로 찾는 데 쓴다 */
  code?: string
}

/** 사이트 루트에 `offline-packs.json` 으로 나간다. 경로는 사이트 루트(=서비스 워커 scope) 기준 */
export type OfflinePacks = {
  version: string
  files: Record<string, number>
  tools: Record<string, string[]>
}

export type PwaPlan = {
  /** 서비스 워커가 설치할 때 저장할 경로. index.html 은 './', 다른 페이지 HTML 은 확장자 없는 주소다(탐색 요청이 이 키로 찾는다) */
  precache: string[]
  /** 미리 저장하지 않는 무거운 파일 */
  heavy: string[]
  packs: OfflinePacks
}

export type PlanOptions = {
  /** 이보다 크고 껍데기에 정적으로 묶이지 않은 파일은 "무거운 파일"이다 */
  heavyBytes: number
  /** public/ 에서 그대로 복사되는 파일(경로·크기). 전부 가벼운 껍데기로 친다 */
  publicFiles: { fileName: string; size: number }[]
  /** offline-packs.json 의 version 을 만드는 해시 함수(테스트에서는 아무 함수나 넣는다) */
  hash: (text: string) => string
}

/** 도구 청크의 대표 모듈은 `src/tools/{도구id}/{컴포넌트}.tsx` 다. 폴더 이름이 곧 도구 id(registry 의 규칙) */
const TOOL_FACADE = /\/src\/tools\/([^/]+)\/[^/]+\.[jt]sx?$/

export const toolIdOf = (facadeModuleId: string | null | undefined) =>
  facadeModuleId ? (TOOL_FACADE.exec(facadeModuleId.replaceAll('\\', '/'))?.[1] ?? null) : null

/**
 * 미리 저장하지 않는 파일. `_headers`·`_redirects` 는 Cloudflare 가 주지 않아 하나라도 섞이면 cache.addAll 이 통째로
 * 실패한다. 나머지는 검색 로봇·공유 미리보기용이거나(404 는 저장할 화면이 아니다) 앱이 쓰지 않는다
 */
const NOT_PRECACHED = new Set(['_headers', '_redirects', '404.html', 'sitemap.xml', 'robots.txt', 'og.png'])

/** 페이지 HTML 은 확장자 없는 주소로 저장한다 — `.html` 로 받으면 Cloudflare 가 넘겨(redirected) 이동 요청에 쓸 수 없는 응답이 된다 */
export const precachePath = (fileName: string) =>
  fileName === 'index.html' ? './' : fileName.replace(/\.html$/, '')

const baseName = (fileName: string) => fileName.slice(fileName.lastIndexOf('/') + 1)

/**
 * 파일 하나에서 이어지는 파일들. dynamic 이 false 면 정적 의존만 따른다(껍데기를 띄우는 데 꼭 필요한 것).
 *
 * `import x from '…?url'` 로 가져온 자산(pdf.js 워커)은 Vite 가 URL 문자열만 내보내는 작은 청크로 감싸고, 지금(Vite 8)은
 * 그 청크의 importedAssets 에 자산이 잡힌다. 다만 이 메타데이터는 Vite 내부 사정이라 버전이 바뀌면 빠질 수 있고, 빠지면
 * pdf-merge 팩에서 워커가 조용히 사라져 오프라인 썸네일이 깨진다. 그래서 청크 코드에 자산 파일 이름이 들어 있으면 그것도
 * 의존으로 친다(이중 안전장치). 이름에 해시가 붙어 있어 우연히 겹칠 일은 사실상 없다.
 */
function edges(file: BundleFile, assetNames: Map<string, string>, dynamic: boolean): string[] {
  const out = [...(file.imports ?? []), ...(file.importedCss ?? []), ...(file.importedAssets ?? [])]
  if (dynamic) out.push(...(file.dynamicImports ?? []))
  if (file.code) {
    for (const [name, fileName] of assetNames) if (fileName !== file.fileName && file.code.includes(name)) out.push(fileName)
  }
  return out
}

function walk(
  start: string[],
  byName: Map<string, BundleFile>,
  assetNames: Map<string, string>,
  dynamic: boolean,
  stopAt: ReadonlySet<string> = new Set(),
) {
  const seen = new Set<string>()
  const stack = [...start]
  while (stack.length) {
    const name = stack.pop()!
    if (seen.has(name) || stopAt.has(name)) continue
    const file = byName.get(name)
    if (!file) continue
    seen.add(name)
    stack.push(...edges(file, assetNames, dynamic))
  }
  return seen
}

export function planPwa(bundle: BundleFile[], options: PlanOptions): PwaPlan {
  const byName = new Map(bundle.map((f) => [f.fileName, f]))
  // 소스맵은 앱이 쓰지 않으므로 어느 쪽에도 넣지 않는다
  const assetNames = new Map(
    bundle.filter((f) => f.kind === 'asset' && !f.fileName.endsWith('.map')).map((f) => [baseName(f.fileName), f.fileName]),
  )

  const entries = bundle.filter((f) => f.kind === 'chunk' && f.isEntry).map((f) => f.fileName)
  const shell = walk(entries, byName, assetNames, false)

  const isHeavy = (f: BundleFile) => !shell.has(f.fileName) && f.size > options.heavyBytes
  const heavy = bundle.filter((f) => !f.fileName.endsWith('.map') && isHeavy(f)).map((f) => f.fileName)
  const heavySet = new Set(heavy)

  // 도구 청크는 껍데기(registry)가 lazy 로 부르는 청크 중 대표 모듈이 도구 폴더 바로 아래 파일인 것
  const toolChunks = new Map<string, string[]>()
  for (const name of shell) {
    for (const dyn of byName.get(name)?.dynamicImports ?? []) {
      const id = toolIdOf(byName.get(dyn)?.facadeModuleId)
      if (id) toolChunks.set(id, [...(toolChunks.get(id) ?? []), dyn])
    }
  }

  const tools: Record<string, string[]> = {}
  const files: Record<string, number> = {}
  for (const [id, chunks] of [...toolChunks].sort(([a], [b]) => a.localeCompare(b))) {
    // 껍데기 청크에서는 멈춘다. 도구 청크는 React 를 쓰려고 껍데기를 import 하는데, 거기서 더 따라가면 껍데기가
    // lazy 로 부르는 다른 도구 전부로 번져 모든 도구가 모든 무거운 파일을 필요로 하는 것처럼 보인다
    const need = [...walk(chunks, byName, assetNames, true, shell)].filter((n) => heavySet.has(n)).sort()
    if (need.length === 0) continue
    tools[id] = need
    for (const n of need) files[n] = byName.get(n)!.size
  }

  const precache = [
    ...bundle
      .filter((f) => !f.fileName.endsWith('.map') && !heavySet.has(f.fileName) && !NOT_PRECACHED.has(f.fileName))
      .map((f) => precachePath(f.fileName)),
    ...options.publicFiles.map((f) => f.fileName).filter((f) => !NOT_PRECACHED.has(f)),
  ]
  const unique = [...new Set(precache)].sort()

  const sortedFiles = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)))
  return {
    precache: unique,
    heavy: heavy.sort(),
    packs: { version: options.hash(JSON.stringify({ files: sortedFiles, tools })), files: sortedFiles, tools },
  }
}

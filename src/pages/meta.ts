/**
 * 주소·title·description 의 원본. React 가 없는 순수 TS 라 앱(라우팅·document.title)과 빌드 플러그인(build/pages.ts)이 함께 읽는다.
 * 껍데기 번들에 들어가므로 화면의 설명 글은 여기 두지 않는다(guides.ts, 화면을 열 때 lazy).
 * 도구를 registry 에 더하면 여기에도 더해야 한다(meta.test.ts 가 빠지면 실패한다).
 */
import { APP_NAME, APP_TAGLINE } from '../config.ts'

export type ToolGroupId = 'image' | 'pdf' | 'pick' | 'life'

/** 홈 카테고리·색인에 보이는 그룹과 그 순서. 이 배열 순서가 화면 순서다 */
export const TOOL_GROUPS: { id: ToolGroupId; name: string }[] = [
  { id: 'image', name: '이미지' },
  { id: 'pdf', name: 'PDF' },
  { id: 'pick', name: '뽑기·추첨' },
  { id: 'life', name: '생활' },
]

export const GROUP_NAME: Record<ToolGroupId, string> = Object.fromEntries(
  TOOL_GROUPS.map((g) => [g.id, g.name]),
) as Record<ToolGroupId, string>

export type Route =
  | { name: 'home' }
  /** tab 은 한 도구 안의 추가 탭 주소(`/tool/{id}/{tab}`)다 */
  | { name: 'tool'; id: string; tab?: string }
  | { name: 'about' }
  | { name: 'offline' }
  | { name: 'notfound' }

export type PageInfo = {
  /** 정규 주소(끝 슬래시 없음, 홈만 '/') */
  path: string
  title: string
  description: string
}

export type ToolPage = PageInfo & { id: string; group: ToolGroupId; name: string }

const titled = (title: string) => `${title} | ${APP_NAME}`

/** `TOOL_PAGES` 의 한 줄을 만든다. 주소는 id 에서, title 뒤의 앱 이름은 자동으로 붙는다 */
export const toolPage = (id: string, group: ToolGroupId, name: string, title: string, description: string): ToolPage => ({
  id,
  group,
  name,
  path: `/tool/${id}`,
  title: titled(title),
  description,
})

/** 화면 순서(그룹끼리 붙여서) — registry 의 `tools` 와 같은 순서다. `toolPage(…)` 로 더한다 */
export const TOOL_PAGES: ToolPage[] = []

export type TabPage = PageInfo & { id: string; tab: string }

/**
 * 한 도구 안에서 주소가 따로 있는 추가 탭. path 는 `/tool/{id}/{tab}` 이고, 첫 탭은 도구 주소(`/tool/{id}`) 그대로다.
 * 여기 더하면 headers.ts 의 `{id}/{tab}` 과 guides.ts 의 path 도 함께 더한다(meta.test.ts 가 확인).
 */
export const TAB_PAGES: TabPage[] = []

export const HOME_PAGE: PageInfo = {
  path: '/',
  title: `${APP_NAME} - ${APP_TAGLINE}`,
  description: '설치 없이 브라우저에서 쓰는 일상 도구상자입니다. 파일과 입력한 내용은 이 기기 밖으로 나가지 않습니다.',
}

export const ABOUT_PAGE: PageInfo = {
  path: '/about',
  title: titled('소개'),
  description: `${APP_NAME} 소개와 기기 내 처리 원칙, 오프라인 사용, 기능 제안 안내입니다.`,
}

export const OFFLINE_PAGE: PageInfo = {
  path: '/offline',
  title: titled('앱 설치'),
  description: `${APP_NAME}를 앱으로 설치하고 인터넷 없이 쓰도록 저장합니다.`,
}

/** 앱이 아는 주소 전부(404 제외) */
export const PAGES: PageInfo[] = [HOME_PAGE, ...TOOL_PAGES, ...TAB_PAGES, ABOUT_PAGE, OFFLINE_PAGE]

export const NOT_FOUND = { title: titled('없는 화면'), heading: '없는 화면입니다', link: '홈으로' }

/** 끝 슬래시·`.html`·`/index` 를 뗀 모양. 정규 주소인지 아는지는 따지지 않는다 */
export function normalizePath(pathname: string): string {
  const path = pathname
    .replace(/\/+$/, '')
    .replace(/\.html$/, '')
    .replace(/\/index$/, '')
  return path || '/'
}

const ROUTES = new Map<string, Route>([
  ['/', { name: 'home' }],
  ['/about', { name: 'about' }],
  ['/offline', { name: 'offline' }],
  ...TOOL_PAGES.map((p): [string, Route] => [p.path, { name: 'tool', id: p.id }]),
  ...TAB_PAGES.map((p): [string, Route] => [p.path, { name: 'tool', id: p.id, tab: p.tab }]),
])

export function parse(pathname: string): Route {
  return ROUTES.get(normalizePath(pathname)) ?? { name: 'notfound' }
}

export const pageOf = (pathname: string): PageInfo | undefined => {
  const path = normalizePath(pathname)
  return PAGES.find((p) => p.path === path)
}

export const toolPath = (id: string) => `/tool/${id}`

/** 예전 해시 주소(`#/`, `#/tool/{id}`, `#/offline`, `#/about`)를 새 주소로. 쿼리는 해시 앞뒤 어디에 있든 남긴다. 예전 주소가 아니면 null */
export function legacyUrl(search: string, hash: string): string | null {
  const m = /^#\/(?:(tool\/[\w-]+)(?:\/[^?]*)?|(offline|about)\/?)?(?:\?(.*))?$/.exec(hash)
  if (!m) return null
  const query = [search.slice(1), m[3]].filter(Boolean).join('&')
  return `/${m[1] ?? m[2] ?? ''}${query ? `?${query}` : ''}`
}

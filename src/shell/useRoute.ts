import { useMemo, useSyncExternalStore } from 'react'
import { legacyUrl, normalizePath, pageOf, parse, type Route } from '../pages/meta'

/**
 * History API 라우팅. 라우터 의존성 없이 location.pathname 이 상태다. 주소 ↔ 화면 규칙은 pages/meta.ts 에 있다.
 * 화면의 링크는 진짜 `<a href>` 이고, 가로채기는 여기 한 곳(startRouting 의 click)에서만 한다 — 문서를 새로 불러오면
 * 뒤에서 돌던 keepAlive 도구(타이머)가 끊긴다.
 */

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const getPath = () => location.pathname

export function usePath() {
  return useSyncExternalStore(subscribe, getPath)
}

export function useRoute(): Route {
  const path = usePath()
  return useMemo(() => parse(path), [path])
}

/** 예전 해시 주소와 끝 슬래시·`.html` 이 붙은 주소를 정규 주소로 바꿔 둔다(기록은 쌓지 않는다). 모르는 주소는 그대로 둔다 */
function canonicalize() {
  const legacy = legacyUrl(location.search, location.hash)
  if (legacy) {
    history.replaceState(history.state, '', legacy)
    return
  }
  const page = pageOf(location.pathname)
  if (page && page.path !== location.pathname) history.replaceState(history.state, '', page.path + location.search + location.hash)
}

export function navigate(to: string) {
  const url = new URL(to, location.href)
  // 지금과 같은 주소면 쌓지 않는다
  if (url.pathname + url.search === location.pathname + location.search) return
  const prev = parse(location.pathname)
  const next = parse(url.pathname)
  history.pushState(null, '', url.pathname + url.search)
  // 같은 도구 안의 탭 이동은 스크롤을 둔다. 저장되는 옛 화면의 스크롤은 pushState 시점의 것이라 뒤에 올려도 된다
  if (!(prev.name === 'tool' && next.name === 'tool' && prev.id === next.id)) window.scrollTo(0, 0)
  notify()
}

/** 새 탭·받기·바깥 링크처럼 브라우저에 맡길 클릭이 아니고, 앱이 아는 주소일 때만 화면 안에서 옮긴다 */
function onClick(e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const a = e.target instanceof Element ? e.target.closest('a[href]') : null
  if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
  const url = new URL(a.href)
  if (url.origin !== location.origin || url.hash || !pageOf(url.pathname)) return
  e.preventDefault()
  navigate(normalizePath(url.pathname) + url.search)
}

function onLocationChange() {
  canonicalize()
  notify()
}

/** main.tsx 에서 그리기 전에 한 번 부른다 — 예전 주소로 들어와도 홈이 번쩍이지 않게 */
export function startRouting() {
  canonicalize()
  window.addEventListener('popstate', onLocationChange)
  window.addEventListener('hashchange', onLocationChange)
  document.addEventListener('click', onClick)
}

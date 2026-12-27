import { APP_NAME } from '../config'
import { NOT_FOUND, pageOf } from '../pages/meta'

/**
 * 탭 제목의 주인은 여기다. 화면이 바뀌면 그 화면의 제목이 되고, 타이머처럼 알릴 일이 있는 도구는 잠깐 덮어쓴다
 * (setTitleOverride). 덮어쓴 동안 화면을 옮겨도 덮어쓴 제목이 남는다.
 */
let pageTitle: string = APP_NAME
let override: string | null = null

const apply = () => {
  const next = override ?? pageTitle
  if (document.title !== next) document.title = next
}

export function setTitleOverride(title: string | null) {
  override = title
  apply()
}

const set = (selector: string, attr: 'content' | 'href', value: string) => document.querySelector(selector)?.setAttribute(attr, value)

/** 화면에 맞춰 title·description·canonical·noindex 를 바꾼다. 처음 값은 빌드가 HTML 에 넣어 둔다 */
export function setPageMeta(pathname: string) {
  const page = pageOf(pathname)
  pageTitle = page?.title ?? NOT_FOUND.title
  apply()

  set('meta[property="og:title"]', 'content', pageTitle)
  if (page) {
    set('meta[name="description"]', 'content', page.description)
    set('meta[property="og:description"]', 'content', page.description)
  }
  // canonical·og:url 은 빌드에 SITE_URL 이 있을 때만 있다
  const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (canonical && page) {
    const url = new URL(page.path, canonical.href).href
    canonical.href = url
    set('meta[property="og:url"]', 'content', url)
  }
  const robots = document.querySelector('meta[name="robots"]')
  const noindex = !page || page.path === '/offline'
  if (noindex && !robots) {
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.append(meta)
  } else if (!noindex) robots?.remove()
}

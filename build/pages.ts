/**
 * 주소마다 내보낼 HTML·robots.txt·sitemap.xml 을 만드는 순수 함수. 원본 글은 src/pages/(앱 화면과 같은 곳)에서 읽는다.
 * React 가 뜨기 전(또는 JS 가 꺼진 때)에 보이는 #root 안의 정적 본문은 앱 화면과 같은 글·같은 클래스를 쓴다.
 */
import { APP_NAME, APP_PRIVACY, APP_TAGLINE, COPYRIGHT } from '../src/config.ts'
import { GUIDES, GUIDE_HEADINGS } from '../src/pages/guides.ts'
import { HEADERS, type HeaderId } from '../src/pages/headers.ts'
import { HOME_EMPTY, HOME_NOTE, NOT_FOUND, PAGES, TOOL_GROUPS, TOOL_PAGES, toolPath, type PageInfo } from '../src/pages/meta.ts'

export const OG_IMAGE = { path: '/og.png', width: 1200, height: 630 }

export const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** `SITE_URL` 환경변수 → 끝 슬래시 없는 출처. 없으면 undefined, https 가 아니거나 경로·쿼리가 있으면 던진다 */
export function parseSiteUrl(raw: string | undefined): string | undefined {
  const value = raw?.trim()
  if (!value) return undefined
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error(`SITE_URL 이 주소가 아닙니다: ${value}`)
  }
  if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password)
    throw new Error(`SITE_URL 은 경로 없는 https 주소여야 합니다(예: https://example.com): ${value}`)
  return url.origin
}

const e = escapeHtml

const header = (title: string, description: string) =>
  `<header class="tool-header"><div><h1>${e(title)}</h1><p>${e(description)}</p></div></header>`

function guideHtml(path: string) {
  const guide = GUIDES[path]
  if (!guide) return ''
  return (
    `<section class="guide"><h2>${e(GUIDE_HEADINGS.usage)}</h2><ul>${guide.usage.map((l) => `<li>${e(l)}</li>`).join('')}</ul>` +
    `<h2>${e(GUIDE_HEADINGS.faq)}</h2>${guide.faq.map(({ q, a }) => `<div><h3>${e(q)}</h3><p>${e(a)}</p></div>`).join('')}</section>`
  )
}

/** 그룹 순서대로, 도구가 있는 그룹만(앱 화면의 toolsByGroup 과 같은 규칙) */
const pagesByGroup = () =>
  TOOL_GROUPS.map((group) => ({ group, pages: TOOL_PAGES.filter((t) => t.group === group.id) })).filter((g) => g.pages.length > 0)

function homeHtml() {
  const sections = pagesByGroup()
    .map(({ group, pages }) => {
      const cards = pages
        .map(
          (t) =>
            `<a class="tool-card" data-group="${group.id}" href="${e(t.path)}"><strong>${e(t.name)}</strong><span class="tool-card-icon"></span></a>`,
        )
        .join('')
      return `<section class="home-group"><h2 class="home-group-title">${e(group.name)}</h2><div class="tool-grid">${cards}</div></section>`
    })
    .join('')
  const groups = sections || `<p class="empty">${e(HOME_EMPTY)}</p>`
  return (
    `<div class="home"><header class="home-hero"><h1>${e(APP_NAME)}</h1><p class="home-tagline">${e(APP_TAGLINE)}</p><p class="home-privacy">${e(APP_PRIVACY)}</p></header>${groups}` +
    `<p class="hint home-note">${e(HOME_NOTE.before)}<a href="/offline">${e(HOME_NOTE.link)}</a>${e(HOME_NOTE.after)}</p></div>`
  )
}

function contentHtml(path: string | null) {
  if (path === null)
    return `<div class="not-found"><header class="tool-header"><div><h1>${e(NOT_FOUND.heading)}</h1><p><a href="/">${e(NOT_FOUND.link)}</a></p></div></header></div>`
  if (path === '/') return homeHtml()
  if (path === '/offline') return header(HEADERS.offline.title, HEADERS.offline.description)
  const id = path.slice('/tool/'.length) as HeaderId
  return header(HEADERS[id].title, HEADERS[id].description) + guideHtml(path)
}

/** #root 안에 넣을 껍데기 모양. 아이콘 자리를 비워 둬서 앱이 뜰 때 글자가 크게 밀리지 않게 한다 */
export function bodyHtml(path: string | null) {
  const item = (href: string, label: string, extra = '') =>
    `<a class="nav-item${extra}" href="${e(href)}"><span class="nav-icon"></span><span class="nav-label">${e(label)}</span></a>`
  const nav = pagesByGroup()
    .map(
      ({ group, pages }) =>
        `<div class="nav-group">${e(group.name)}</div>` + pages.map((t) => item(toolPath(t.id), t.name)).join(''),
    )
    .join('')
  return (
    `<div class="app"><header class="appbar"><a class="brand" href="/"><img class="logo" src="/favicon.svg" alt="" width="28" height="28"><span class="brand-name">${e(APP_NAME)}</span></a></header>` +
    `<div class="shell"><nav class="sidebar" aria-label="도구 목록">${item('/', '홈', ' nav-home')}${nav}</nav><main class="content">${contentHtml(path)}</main></div>` +
    `<footer class="app-footer">${e(COPYRIGHT)}</footer></div>`
  )
}

function headTags(page: PageInfo | null, siteUrl: string | undefined) {
  const title = page?.title ?? NOT_FOUND.title
  const meta = (key: 'name' | 'property', name: string, content: string) => `<meta ${key}="${name}" content="${e(content)}" />`
  const tags = [
    meta('property', 'og:title', title),
    ...(page ? [meta('property', 'og:description', page.description)] : []),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'ko_KR'),
    meta('property', 'og:site_name', APP_NAME),
    meta('name', 'twitter:card', siteUrl && page ? 'summary_large_image' : 'summary'),
  ]
  if (!page || page.path === '/offline') tags.push(meta('name', 'robots', 'noindex'))
  if (siteUrl && page) {
    const url = siteUrl + page.path
    tags.push(
      `<link rel="canonical" href="${e(url)}" />`,
      meta('property', 'og:url', url),
      meta('property', 'og:image', siteUrl + OG_IMAGE.path),
      meta('property', 'og:image:width', String(OG_IMAGE.width)),
      meta('property', 'og:image:height', String(OG_IMAGE.height)),
    )
  }
  return tags.join('\n    ')
}

/** 빌드된 index.html 을 틀로 한 화면의 HTML 을 만든다. 틀의 자리가 사라졌으면 조용히 빈 페이지를 내지 않고 던진다 */
export function pageHtml(template: string, page: PageInfo | null, siteUrl: string | undefined) {
  const fill = (html: string, pattern: RegExp, value: string) => {
    if (!pattern.test(html)) throw new Error(`index.html 에 ${pattern} 자리가 없습니다`)
    return html.replace(pattern, () => value)
  }
  let html = fill(template, /<title>[^<]*<\/title>/, `<title>${e(page?.title ?? NOT_FOUND.title)}</title>`)
  html = fill(
    html,
    /<meta name="description"[^>]*>/,
    page ? `<meta name="description" content="${e(page.description)}" />` : '',
  )
  html = fill(html, /<\/head>/, `  ${headTags(page, siteUrl)}\n  </head>`)
  return fill(html, /<div id="root"><\/div>/, `<div id="root">${bodyHtml(page?.path ?? null)}</div>`)
}

export const htmlFileOf = (path: string) => (path === '/' ? 'index.html' : `${path.slice(1)}.html`)

/** 출력 폴더에 쓸 파일 전부(파일 이름 → 내용). index.html 도 포함한다 */
export function renderPages(template: string, siteUrl: string | undefined): Record<string, string> {
  const files: Record<string, string> = {}
  for (const page of PAGES) files[htmlFileOf(page.path)] = pageHtml(template, page, siteUrl)
  files['404.html'] = pageHtml(template, null, siteUrl)

  const robots = ['User-agent: *', 'Allow: /']
  if (siteUrl) {
    robots.push('', `Sitemap: ${siteUrl}/sitemap.xml`)
    const urls = PAGES.filter((p) => p.path !== '/offline').map((p) => `  <url><loc>${e(siteUrl + p.path)}</loc></url>`)
    files['sitemap.xml'] =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  }
  files['robots.txt'] = `${robots.join('\n')}\n`
  return files
}

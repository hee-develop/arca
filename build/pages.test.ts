import { readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { GUIDES } from '../src/pages/guides.ts'
import { HEADERS } from '../src/pages/headers.ts'
import { HOME_PAGE, OFFLINE_PAGE, PAGES, TAB_PAGES, TOOL_PAGES, toolPage, type PageInfo } from '../src/pages/meta.ts'
import { escapeHtml, htmlFileOf, pageHtml, parseSiteUrl, renderPages } from './pages.ts'

// 실제 index.html 을 틀로 쓴다 — 채울 자리가 사라지면 여기서 걸린다
const template = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const SITE = 'https://example.com'
const html = (files: Record<string, string>) => Object.entries(files).filter(([name]) => name.endsWith('.html'))
const tag = (doc: string, pattern: RegExp) => pattern.exec(doc)?.[1]
const title = (doc: string) => tag(doc, /<title>([^<]*)<\/title>/)
const description = (doc: string) => tag(doc, /<meta name="description" content="([^"]*)"/)
const canonical = (doc: string) => tag(doc, /<link rel="canonical" href="([^"]*)"/)

describe('renderPages', () => {
  const plain = renderPages(template, undefined)
  const sited = renderPages(template, SITE)

  it('주소마다 HTML 과 404.html 을 낸다', () => {
    expect(html(plain).map(([name]) => name).sort()).toEqual([...PAGES.map((p) => htmlFileOf(p.path)), '404.html'].sort())
    expect(plain).toHaveProperty(['offline.html'])
    expect(plain).toHaveProperty(['index.html'])
  })

  it('title·description 이 페이지마다 다르다', () => {
    const pages = PAGES.map((p) => plain[htmlFileOf(p.path)])
    expect(new Set(pages.map(title)).size).toBe(PAGES.length)
    expect(new Set(pages.map(description)).size).toBe(PAGES.length)
    for (const p of PAGES) expect(title(plain[htmlFileOf(p.path)]), p.path).toBe(escapeHtml(p.title))
  })

  it('홈 정적 본문에 앱 화면과 같은 머리 문구와 안내가 있다', () => {
    const home = plain['index.html']
    expect(home).toContain(
      '<h1>arca</h1><p class="home-tagline">당신을 위한 도구상자</p><p class="home-privacy">파일과 입력한 내용은 이 기기 밖으로 나가지 않습니다</p>',
    )
    expect(home).toContain('<p class="hint home-note">앱으로 설치하거나 인터넷 없이 쓰려면 <a href="/offline">오프라인·설치</a>를 보세요.</p>')
  })

  it('404 를 포함한 모든 정적 HTML 의 맨 아래에 저작권 줄이 있다', () => {
    for (const [name, doc] of html(plain))
      expect(doc, name).toContain('</main></div><footer class="app-footer">© 2026 arca. All rights reserved.</footer></div></div>')
  })

  it('SITE_URL 이 없으면 canonical·og:url·og:image·sitemap 이 없다', () => {
    for (const [name, doc] of html(plain)) expect(doc, name).not.toMatch(/rel="canonical"|og:url|og:image/)
    expect(plain).not.toHaveProperty(['sitemap.xml'])
    expect(plain['robots.txt']).toBe('User-agent: *\nAllow: /\n')
  })

  it('SITE_URL 이 있으면 주소마다 canonical 과 sitemap 을 낸다', () => {
    for (const p of PAGES) {
      const doc = sited[htmlFileOf(p.path)]
      expect(canonical(doc), p.path).toBe(SITE + p.path)
      expect(doc).toContain(`<meta property="og:url" content="${SITE}${p.path}" />`)
      expect(doc).toContain(`<meta property="og:image" content="${SITE}/og.png" />`)
    }
    expect(sited['404.html']).not.toMatch(/rel="canonical"|og:url/)
    expect(sited['robots.txt']).toContain(`Sitemap: ${SITE}/sitemap.xml`)
    const locs = [...sited['sitemap.xml'].matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])
    expect(locs).toEqual(PAGES.filter((p) => p.path !== '/offline').map((p) => SITE + p.path))
  })

  it('noindex 는 /offline 과 404 에만', () => {
    const noindex = html(sited).filter(([, doc]) => doc.includes('content="noindex"')).map(([name]) => name)
    expect(noindex.sort()).toEqual(['404.html', 'offline.html'])
  })

  it('HTML 을 이스케이프하고, $ 가 든 글도 그대로 넣는다', () => {
    const page: PageInfo = { path: '/', title: `<b>"a" & 'b' $& $1</b>`, description: `"><script>x</script>` }
    const doc = pageHtml(template, page, SITE)
    expect(doc).toContain('<title>&lt;b&gt;&quot;a&quot; &amp; &#39;b&#39; $&amp; $1&lt;/b&gt;</title>')
    expect(doc).not.toContain('<script>x</script>')
    expect(description(doc)).toBe('&quot;&gt;&lt;script&gt;x&lt;/script&gt;')
  })

  it('틀에 채울 자리가 없으면 던진다', () => {
    expect(() => pageHtml(template.replace('<div id="root"></div>', ''), PAGES[0], undefined)).toThrow()
  })
})

// 실제 도구 목록에 기대지 않도록 주소 목록·제목·설명 글을 이 블록 안에서만 갈아 끼운다
function withPages(tools: typeof TOOL_PAGES, tabs: typeof TAB_PAGES) {
  const real = { tools: [...TOOL_PAGES], tabs: [...TAB_PAGES], pages: [...PAGES] }
  beforeAll(() => {
    TOOL_PAGES.splice(0, Infinity, ...tools)
    TAB_PAGES.splice(0, Infinity, ...tabs)
    PAGES.splice(0, Infinity, HOME_PAGE, ...tools, ...tabs, OFFLINE_PAGE)
  })
  afterAll(() => {
    TOOL_PAGES.splice(0, Infinity, ...real.tools)
    TAB_PAGES.splice(0, Infinity, ...real.tabs)
    PAGES.splice(0, Infinity, ...real.pages)
  })
}

describe('도구가 없을 때', () => {
  withPages([], [])

  it('홈 정적 본문은 빈 상태 문구 하나이고, 그룹 머리글·카드가 없다', () => {
    const home = renderPages(template, undefined)['index.html']
    expect(home).toContain('<p class="empty">도구를 준비하고 있습니다</p>')
    expect(home).not.toMatch(/home-group|tool-card|nav-group/)
  })
})

describe('도구가 있을 때', () => {
  const tool = toolPage('sample-tool', 'life', '보기 도구', '보기 도구', '보기 도구 설명')
  const tab = { id: 'sample-tool', tab: 'extra', path: '/tool/sample-tool/extra', title: '보기 탭 | arca', description: '보기 탭 설명' }
  withPages([tool], [tab])

  const headers = HEADERS as Record<string, { title: string; description: string }>
  beforeAll(() => {
    headers['sample-tool'] = { title: '보기 도구', description: '첫 탭' }
    headers['sample-tool/extra'] = { title: '보기 탭', description: '둘째 탭' }
    GUIDES['/tool/sample-tool/extra'] = { usage: ['<b>넣기</b>'], faq: [{ q: '왜 "따옴표"인가요?', a: '이스케이프 확인' }] }
  })
  afterAll(() => {
    delete headers['sample-tool']
    delete headers['sample-tool/extra']
    delete GUIDES['/tool/sample-tool/extra']
  })

  it('도구·탭 주소마다 HTML 을 내고, #root 안에 제목·설명 글이 있다', () => {
    const files = renderPages(template, undefined)
    expect(files).toHaveProperty(['tool/sample-tool.html'])
    const doc = files['tool/sample-tool/extra.html']
    expect(doc).toContain('<div id="root"><div class="app">')
    expect(doc).toContain('<h1>보기 탭</h1><p>둘째 탭</p>')
    expect(doc).toContain('<li>&lt;b&gt;넣기&lt;/b&gt;</li>')
    expect(doc).toContain(`<h3>${escapeHtml('왜 "따옴표"인가요?')}</h3>`)
  })

  it('홈에는 도구 링크와 그 도구의 그룹만 있고 빈 상태 문구가 없다', () => {
    const home = renderPages(template, undefined)['index.html']
    const cards = [...home.matchAll(/class="tool-card" data-group="\w+" href="([^"]*)"/g)].map((m) => m[1])
    expect(cards).toEqual([tool.path])
    expect([...home.matchAll(/class="home-group-title">([^<]*)</g)].map((m) => m[1])).toEqual(['생활'])
    expect([...home.matchAll(/class="nav-group">([^<]*)</g)].map((m) => m[1])).toEqual(['생활'])
    expect(home).not.toContain('class="empty"')
  })
})

describe('parseSiteUrl', () => {
  it('https 출처만 받는다', () => {
    expect(parseSiteUrl(undefined)).toBeUndefined()
    expect(parseSiteUrl('  ')).toBeUndefined()
    expect(parseSiteUrl('https://example.com/')).toBe(SITE)
    expect(parseSiteUrl(SITE)).toBe(SITE)
  })

  it.each(['http://example.com', 'example.com', 'https://example.com/app', 'https://example.com/?a=1', 'https://example.com/#x'])(
    '%s 는 거절한다',
    (value) => expect(() => parseSiteUrl(value)).toThrow(/SITE_URL/),
  )
})

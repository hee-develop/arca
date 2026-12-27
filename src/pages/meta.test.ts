import { describe, expect, it } from 'vitest'
import { tools } from '../tools/registry'
import { GUIDES } from './guides'
import { HEADERS } from './headers'
import { NOT_FOUND, PAGES, TAB_PAGES, TOOL_PAGES, legacyUrl, normalizePath, pageOf, parse } from './meta'

describe('registry 와 주소 목록', () => {
  it('도구가 빠짐없이 같은 순서·이름·그룹으로 있다', () => {
    const pick = (t: { id: string; name: string; group: string }) => [t.id, t.name, t.group]
    expect(TOOL_PAGES.map(pick)).toEqual(tools.map(pick))
  })

  it('도구마다 화면 제목·설명 글이 있고, 추가 탭에도 설명 글이 있다', () => {
    for (const t of tools) expect(HEADERS, t.id).toHaveProperty([t.id])
    for (const t of TAB_PAGES) expect(HEADERS, t.path).toHaveProperty([`${t.id}/${t.tab}`])
    expect(Object.keys(GUIDES).sort()).toEqual([...TOOL_PAGES, ...TAB_PAGES].map((p) => p.path).sort())
    for (const [path, g] of Object.entries(GUIDES)) {
      expect(g.usage.length, path).toBeGreaterThanOrEqual(2)
      expect(g.usage.length, path).toBeLessThanOrEqual(3)
      expect(g.faq.length, path).toBeGreaterThanOrEqual(2)
      expect(g.faq.length, path).toBeLessThanOrEqual(4)
    }
  })

  it('title·description 이 주소마다 다르고, 범위에 물결표를 쓰지 않는다', () => {
    expect(new Set(PAGES.map((p) => p.title)).size).toBe(PAGES.length)
    expect(new Set(PAGES.map((p) => p.description)).size).toBe(PAGES.length)
    expect(JSON.stringify([PAGES, HEADERS, GUIDES])).not.toContain('~')
  })
})

describe('글', () => {
  it('영문·숫자 뒤의 조사는 붙여 쓴다', () => {
    const spaced = /[A-Za-z0-9%㎡℉℃] (?:으로는|에서는|으로|에서|에는|로는|까지|부터|보다|처럼|마다|이나|인가요|입니다|이고|이며|인지|을|를|은|는|이|가|로|와|과|도|의|에|만|나)(?![가-힣])/
    const texts: string[] = []
    JSON.stringify([PAGES, HEADERS, GUIDES, NOT_FOUND], (_key, value) => {
      if (typeof value === 'string') texts.push(value)
      return value
    })
    expect(texts.filter((t) => spaced.test(t))).toEqual([])
  })
})

describe('parse', () => {
  it('정규 주소', () => {
    expect(parse('/')).toEqual({ name: 'home' })
    expect(parse('/about')).toEqual({ name: 'about' })
    expect(parse('/offline')).toEqual({ name: 'offline' })
  })

  it('끝 슬래시·.html·/index 는 같은 화면이고 정규 주소를 안다', () => {
    for (const path of ['/offline/', '/offline.html', '/offline//']) {
      expect(normalizePath(path), path).toBe('/offline')
      expect(pageOf(path)?.path, path).toBe('/offline')
    }
    for (const path of ['/about/', '/about.html']) {
      expect(normalizePath(path), path).toBe('/about')
      expect(pageOf(path)?.path, path).toBe('/about')
    }
    expect(normalizePath('/index.html')).toBe('/')
    expect(normalizePath('//')).toBe('/')
  })

  it('모르는 주소는 홈이 아니라 없는 화면이다', () => {
    for (const path of ['/tool/nope', '/tool', '/tool/nope/extra', '/offline/extra', '/offlinex', '/aboutx', '/x'])
      expect(parse(path), path).toEqual({ name: 'notfound' })
  })
})

describe('legacyUrl — 예전 해시 주소', () => {
  it('새 주소로 바꾸고 쿼리를 남긴다', () => {
    expect(legacyUrl('', '#/')).toBe('/')
    expect(legacyUrl('', '#/tool/pdf-merge')).toBe('/tool/pdf-merge')
    expect(legacyUrl('', '#/tool/pdf-merge/')).toBe('/tool/pdf-merge')
    expect(legacyUrl('', '#/offline/')).toBe('/offline')
    expect(legacyUrl('', '#/about/')).toBe('/about')
    expect(legacyUrl('?from=a', '#/tool/dday')).toBe('/tool/dday?from=a')
    expect(legacyUrl('?from=a', '#/tool/dday?b=1')).toBe('/tool/dday?from=a&b=1')
    expect(legacyUrl('', '#/tool/nope')).toBe('/tool/nope')
  })

  it('예전 주소가 아닌 해시는 건드리지 않는다', () => {
    for (const hash of ['', '#', '#section', '#/offlinex', '#/unknown']) expect(legacyUrl('', hash), hash).toBeNull()
  })
})

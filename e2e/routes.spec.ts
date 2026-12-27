import { expect, test, type Page } from '@playwright/test'

/*
 * 화면별 주소(History API)와 주소마다의 HTML. `vite preview` 가 Cloudflare Pages 처럼 주소를 푼다(build/pages-plugin.ts).
 */

const h1 = (page: Page) => page.locator('main h1')
const mark = (page: Page) => page.evaluate(() => ((window as unknown as { __same: boolean }).__same = true))
const sameDocument = (page: Page) => page.evaluate(() => (window as unknown as { __same?: boolean }).__same === true)
const aboutLink = (page: Page) => page.locator('.appbar').getByRole('link', { name: '소개' })
const offlineLink = (page: Page) => page.locator('.appbar').getByRole('link', { name: '앱 설치' })
const path = (page: Page) => {
  const url = new URL(page.url())
  return url.pathname + url.search + url.hash
}

test('깊은 주소를 직접 열고 새로고침해도 그 화면이다', { tag: '@core' }, async ({ page }) => {
  for (const [url, heading, title] of [
    ['/about', 'arca 소개', '소개 | arca'],
    ['/offline', '앱 설치', '앱 설치 | arca'],
  ] as const) {
    const res = await page.goto(url)
    expect(res!.status(), url).toBe(200)
    await expect(h1(page), url).toHaveText(heading)
    await expect(page, url).toHaveTitle(title)
    await page.reload()
    await expect(h1(page), url).toHaveText(heading)
    expect(path(page), url).toBe(url)
  }
})

test('화면 안의 이동은 문서를 새로 불러오지 않고, 제목이 바뀌고, 뒤로·앞으로가 된다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await expect(h1(page)).toHaveText('arca')
  await mark(page)

  await aboutLink(page).click()
  await expect(h1(page)).toHaveText('arca 소개')
  await expect(page).toHaveTitle('소개 | arca')
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)

  await offlineLink(page).click()
  await expect(h1(page)).toHaveText('앱 설치')
  await expect(page).toHaveTitle('앱 설치 | arca')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /앱으로 설치하고/)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex')

  // 지금과 같은 주소의 링크는 기록을 쌓지 않는다
  const length = await page.evaluate(() => history.length)
  await offlineLink(page).click()
  expect(await page.evaluate(() => history.length)).toBe(length)

  await page.goBack()
  await expect(h1(page)).toHaveText('arca 소개')
  await page.goBack()
  await expect(h1(page)).toHaveText('arca')
  await expect(page).toHaveTitle('arca - 브라우저 안에서 바로 쓰는 일상 도구상자')
  await page.goForward()
  await expect(h1(page)).toHaveText('arca 소개')
  await page.locator('.brand').click()
  await expect(h1(page)).toHaveText('arca')
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  expect(await sameDocument(page)).toBe(true)
})

test('새 화면으로 가면 맨 위에서 시작한다', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 200 })
  await page.goto('/about')
  await page.locator('.app-footer').scrollIntoViewIfNeeded()
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0)
  // 링크를 화면에 끌어오느라 스크롤하지 않도록 DOM 에서 누른다
  await page.locator('.appbar a[href="/offline"]').evaluate((a: HTMLElement) => a.click())
  await expect(h1(page)).toHaveText('앱 설치')
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test.describe('예전 해시 주소', () => {
  test('처음 들어올 때 새 주소로 바꾸고 쿼리를 남기며, 기록을 쌓지 않는다', { tag: '@core' }, async ({ page }) => {
    await page.goto('/?from=old#/offline')
    await expect(h1(page)).toHaveText('앱 설치')
    expect(path(page)).toBe('/offline?from=old')
    await expect(page.locator('html')).not.toHaveClass(/legacy-hash/)
    expect(await page.evaluate(() => history.length)).toBe(2) // about:blank + 이 화면

    await page.goto('/#/')
    await expect(h1(page)).toHaveText('arca')
    expect(path(page)).toBe('/')

    await page.goto('/?from=old#/tool/nope')
    await expect(h1(page)).toHaveText('없는 화면입니다')
    expect(path(page)).toBe('/tool/nope?from=old')
  })

  test('열린 채로 해시가 바뀌어도 새 주소로 옮긴다', async ({ page }) => {
    await page.goto('/')
    await expect(h1(page)).toHaveText('arca')
    await mark(page)
    await page.evaluate(() => (location.hash = '#/offline'))
    await expect(h1(page)).toHaveText('앱 설치')
    expect(path(page)).toBe('/offline')
    expect(await sameDocument(page)).toBe(true)
  })

  test('스크립트가 돌기 전에는 홈 본문을 가려 번쩍이지 않는다', async ({ page }) => {
    await page.route('**/assets/index-*.js', (route) => route.abort())
    await page.goto('/#/offline')
    await expect(page.locator('.home')).toBeHidden()
  })
})

test('보조키를 누른 클릭은 브라우저에 맡겨 새 탭이 열린다', async ({ page, context }) => {
  await page.goto('/')
  await expect(h1(page)).toHaveText('arca')
  const [opened] = await Promise.all([
    context.waitForEvent('page'),
    offlineLink(page).click({ modifiers: ['ControlOrMeta'] }),
  ])
  await expect(h1(opened)).toHaveText('앱 설치')
  await expect(h1(page)).toHaveText('arca')
  expect(path(page)).toBe('/')
})

test('없는 주소는 상태 404 와 "없는 화면입니다"이고, 홈으로 갈 수 있다', { tag: '@core' }, async ({ page }) => {
  for (const url of ['/nothing', '/tool/nope', '/tool/nope/x']) {
    const res = await page.goto(url)
    expect(res!.status(), url).toBe(404)
    await expect(h1(page)).toHaveText('없는 화면입니다')
    await expect(page).toHaveTitle('없는 화면 | arca')
    expect(path(page)).toBe(url)
  }
  await mark(page)
  await page.locator('.not-found').getByRole('link', { name: '홈으로' }).click()
  await expect(h1(page)).toHaveText('arca')
  expect(await sameDocument(page)).toBe(true)
})

test('.html 과 끝 슬래시는 정규 주소로 넘기고, 설정 파일은 주지 않는다', async ({ page }) => {
  for (const [from, to] of [
    ['/about.html', '/about'],
    ['/offline.html?a=1', '/offline?a=1'],
    ['/offline/', '/offline'],
    ['/index.html', '/'],
  ]) {
    const res = await page.request.get(from, { maxRedirects: 0 })
    expect(res.status(), from).toBe(308)
    expect(res.headers().location, from).toBe(to)
  }
  expect((await page.request.get('/_headers')).status()).toBe(404)
})

test.describe('JS 를 끈 상태', () => {
  test.use({ javaScriptEnabled: false })

  test('주소마다 제목·설명이 보이고, 링크로 옮겨 갈 수 있다', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.brand-name')).toHaveText('arca')
    await aboutLink(page).click()
    await expect(h1(page)).toHaveText('arca 소개')
    await offlineLink(page).click()
    await expect(h1(page)).toHaveText('앱 설치')
    await expect(page.locator('.tool-header p')).toContainText('앱처럼 설치하고')
  })
})

test('JS 없이 보이는 글과 앱이 그린 글이 같다', async ({ page, browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const still = await context.newPage()
  for (const [url, selectors] of [
    ['/', ['.brand-name', '.app-footer']],
    ['/about', ['.tool-header h1', '.tool-header p', '.app-footer']],
    ['/offline', ['.tool-header h1', '.tool-header p', '.app-footer']],
  ] as const) {
    await still.goto(url)
    await page.goto(url)
    for (const selector of selectors) {
      await expect(page.locator(selector)).toBeVisible()
      expect(await page.locator(selector).textContent(), `${url} ${selector}`).toBe(await still.locator(selector).textContent())
    }
  }
  await context.close()
})

test('오프라인에서도 깊은 주소가 열린다(쿼리·끝 슬래시 포함)', { tag: '@core' }, async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)

  for (const [url, heading] of [
    ['/about', 'arca 소개'],
    ['/offline', '앱 설치'],
    ['/offline/?from=a', '앱 설치'],
  ] as const) {
    const res = await page.goto(url)
    expect(res!.status(), url).toBe(200)
    await expect(h1(page), url).toHaveText(heading)
    // 홈 문서가 아니라 그 화면의 저장된 문서다
    expect(await res!.text(), url).not.toContain('class="home"')
  }
  // 저장하지 않은 주소는 홈 문서를 받아 앱이 없는 화면을 보여 준다
  await page.goto('/nothing')
  await expect(h1(page)).toHaveText('없는 화면입니다')
})

test('온라인이면 서비스 워커가 있어도 없는 주소는 404 다', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const res = await page.goto('/nothing')
  expect(res!.status()).toBe(404)
})

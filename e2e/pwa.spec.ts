import { expect, test, type Page } from '@playwright/test'

/*
 * PWA: 매니페스트·서비스 워커·오프라인·설치. 서비스 워커는 브라우저 컨텍스트 안에서만 살고 테스트마다 컨텍스트가 새로
 * 만들어지므로, 각 테스트는 첫 방문에서 시작한다.
 */

/** 서비스 워커가 앱 화면을 다 저장하고(activated) 이 페이지를 맡을 때까지 기다린다. clients.claim() 이라 새로고침 없이 맡는다 */
async function waitForSw(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined))
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
}

test('매니페스트가 걸려 있고 필수 항목·아이콘이 있다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href).toBe('/manifest.webmanifest')

  const res = await page.request.get(href!)
  expect(res.status()).toBe(200)
  const manifest = await res.json()
  expect(manifest).toMatchObject({
    name: 'arca',
    short_name: 'arca',
    lang: 'ko',
    start_url: './',
    scope: './',
    display: 'standalone',
    theme_color: '#16653c',
  })
  expect(manifest.description).toBe('브라우저 안에서 바로 쓰는 일상 도구상자. 파일과 입력한 내용은 이 기기 밖으로 나가지 않습니다')
  expect(manifest.background_color).toMatch(/^#[0-9a-f]{6}$/i)

  const icons = manifest.icons as { src: string; sizes: string; purpose: string }[]
  const has = (sizes: string, purpose: string) => icons.some((i) => i.sizes === sizes && i.purpose === purpose)
  expect(has('192x192', 'any')).toBe(true)
  expect(has('512x512', 'any')).toBe(true)
  expect(has('512x512', 'maskable')).toBe(true)
  for (const icon of icons) {
    const r = await page.request.get(new URL(icon.src, res.url()).href)
    expect(r.status(), icon.src).toBe(200)
    expect(r.headers()['content-type'], icon.src).toContain('image/png')
  }
})

test('서비스 워커가 등록돼 페이지를 맡고, 앱 설치 화면이 준비됨을 알린다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await waitForSw(page)

  const scope = await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.scope)
  expect(scope).toBe(new URL('/', page.url()).href)

  // 앱 화면 캐시에 index.html 과, 아직 한 번도 열지 않은 lazy 청크(소개·앱 설치 화면)가 들어 있다
  const cached = await page.evaluate(async () => {
    const name = (await caches.keys()).find((k) => k.startsWith('arca-shell-'))!
    return (await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname)
  })
  expect(cached).toContain('/')
  expect(cached).toContain('/about')
  expect(cached).toContain('/manifest.webmanifest')
  expect(cached).toContain('/offline-packs.json')
  expect(cached.some((p) => /\/assets\/OfflinePage-.*\.js$/.test(p))).toBe(true)
  expect(cached.some((p) => /\/assets\/AboutPage-.*\.js$/.test(p))).toBe(true)

  await page.locator('.appbar').getByRole('link', { name: '앱 설치' }).click()
  await expect(page).toHaveURL(/\/offline$/)
  await expect(page.getByRole('heading', { level: 1, name: '앱 설치' })).toBeVisible()
  await expect(page.locator('.shell-status')).toHaveAttribute('data-sw', 'ready')
  await expect(page.locator('.shell-status')).toContainText('인터넷이 끊겨도 열립니다')
})

test('오프라인에서 새로고침해도 홈이 뜨고, 열어 본 적 없는 화면도 열린다', { tag: '@core' }, async ({ page, context }) => {
  await page.goto('/')
  await waitForSw(page)

  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.brand-name')).toHaveText('arca')

  // 이 화면들의 청크는 한 번도 열지 않았지만 서비스 워커가 미리 받아 뒀다
  await page.locator('.appbar').getByRole('link', { name: '소개' }).click()
  await expect(page.locator('.tool-header h1')).toHaveText('arca 소개')

  await page.locator('.appbar').getByRole('link', { name: '앱 설치' }).click()
  await expect(page.locator('.offline-page .shell-status')).toContainText('인터넷이 끊겨도 열립니다')

  // 쿼리가 붙은 주소로 들어와도 저장된 그 화면의 문서로 응답한다
  await page.goto('/offline?from=offline')
  await expect(page.locator('.tool-header h1')).toHaveText('앱 설치')
})

test('앱 설치와 소개는 도구 목록에 섞이지 않고, 상단바에서 들어갈 수 있다', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.index-row a[href="/offline"]')).toHaveCount(0)
  await expect(page.locator('.index-row a[href="/about"]')).toHaveCount(0)

  await page.locator('.appbar').getByRole('link', { name: '앱 설치' }).click()
  await expect(page.getByRole('heading', { level: 1, name: '앱 설치' })).toBeVisible()
  await expect(page.locator('.appbar a[href="/offline"]')).toHaveClass(/active/)
})

test.describe('설치 버튼 (Chrome·Edge·안드로이드)', () => {
  /** 브라우저가 설치 조건을 만족했을 때 보내는 이벤트를 흉내 낸다. prompt()·userChoice 는 가짜다 */
  const fireInstallPrompt = (page: Page, outcome: 'accepted' | 'dismissed') =>
    page.evaluate((outcome) => {
      const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & Record<string, unknown>
      const w = window as unknown as { __prompted: number }
      w.__prompted = 0
      event.prompt = () => {
        w.__prompted += 1
        return Promise.resolve()
      }
      event.userChoice = Promise.resolve({ outcome })
      window.dispatchEvent(event)
      return event.defaultPrevented
    }, outcome)
  const prompted = (page: Page) => page.evaluate(() => (window as unknown as { __prompted: number }).__prompted)

  test('이벤트가 오기 전에는 안내만 보이다가, 오면 설치 화면에 버튼이 나타나고 누르면 설치 창을 띄운다', async ({ page }) => {
    await page.goto('/offline')
    await expect(page.getByRole('heading', { level: 1, name: '앱 설치' })).toBeVisible()
    await expect(page.locator('.offline-install')).toHaveCount(0)
    await expect(page.locator('.offline-page')).toContainText('이 브라우저에서는 설치 버튼을 띄울 수 없습니다')

    // 브라우저 기본 안내를 막았는지(preventDefault)도 본다
    expect(await fireInstallPrompt(page, 'accepted')).toBe(true)
    const installBtn = page.locator('.offline-install')
    await expect(installBtn).toBeVisible()
    await expect(installBtn).toHaveText('앱 설치')

    await installBtn.click()
    expect(await prompted(page)).toBe(1)
    // 설치를 받아들이면 버튼은 사라지고 설치됨으로 바뀐다
    await expect(installBtn).toHaveCount(0)
    await expect(page.locator('.offline-page .badge')).toHaveText('설치됨')
  })

  test('설치 창을 닫으면 버튼이 사라진다(이벤트는 한 번만 쓸 수 있다)', async ({ page }) => {
    await page.goto('/offline')
    await fireInstallPrompt(page, 'dismissed')
    await page.locator('.offline-install').click()
    expect(await prompted(page)).toBe(1)
    await expect(page.locator('.offline-install')).toHaveCount(0)
    await expect(page.locator('.offline-page .badge')).toHaveCount(0)
  })
})

test.describe('iPhone Safari', () => {
  test.use({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  })

  test('상단바의 "앱 설치"가 공유 → 홈 화면에 추가 안내로 데려간다', async ({ page }) => {
    await page.goto('/')
    const link = page.locator('.appbar').getByRole('link', { name: '앱 설치' })
    await expect(link).toBeVisible()
    await link.click()
    await expect(page).toHaveURL(/\/offline$/)

    const guide = page.locator('.ios-steps')
    await expect(guide).toBeVisible()
    await expect(guide.locator('li')).toHaveCount(3)
    await expect(guide).toContainText('공유')
    await expect(guide).toContainText('홈 화면에 추가')
  })
})

test.describe('설치된 앱으로 열렸을 때', () => {
  test('설치 버튼 대신 설치됨을 보여 준다', async ({ page }) => {
    await page.addInitScript(() => {
      const real = window.matchMedia.bind(window)
      window.matchMedia = (q: string) =>
        q === '(display-mode: standalone)' ? ({ ...real(q), matches: true, media: q, addEventListener() {} } as MediaQueryList) : real(q)
    })
    await page.goto('/offline')
    await expect(page.locator('.offline-page .badge')).toHaveText('설치됨')
    await expect(page.locator('.offline-page')).toContainText('이 기기에 설치돼 있습니다')
    await expect(page.locator('.offline-install')).toHaveCount(0)
  })
})

test('새 버전이 받아지면 알림만 띄우고, 새로고침을 누를 때 넘어간다', async ({ page }) => {
  await page.goto('/')
  await waitForSw(page)

  /*
   * 새 빌드를 흉내 낸다. 서비스 워커 스크립트 요청은 page.route·context.route 로 가로챌 수 없어서(Chromium 이 브라우저
   * 쪽에서 직접 받는다), 같은 scope 에 주소만 다른 스크립트를 등록한다. 브라우저는 이것을 같은 등록의 업데이트로 다뤄
   * 새 워커를 설치하고 대기시킨다 — 실제 배포에서 sw.js 내용이 바뀌었을 때와 같은 경로(updatefound → waiting)다
   */
  // 이 문서가 새로고침되면 사라지는 표시
  await page.evaluate(() => ((window as unknown as { __sameDocument: boolean }).__sameDocument = true))
  await page.evaluate(() => navigator.serviceWorker.register('/sw.js?next', { scope: '/' }).then(() => undefined))

  const bar = page.locator('.update-bar')
  await expect(bar).toContainText('새 버전이 있습니다')
  // 저절로 새로고침하지 않는다 — 도구에 쓰던 것이 있을 수 있다
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument)).toBe(true)
  expect(await page.evaluate(() => navigator.serviceWorker.controller!.scriptURL)).not.toContain('?next')

  // 누르면 새 워커가 자리를 잡고(controllerchange) 그때 새로고침된다
  await Promise.all([page.waitForEvent('load'), bar.getByRole('button', { name: '새로고침' }).click()])
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument)).toBeUndefined()
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL)).toContain('?next')
})

import { expect, test } from '@playwright/test'

test('홈 머리에 도구상자 문구와 전송하지 않는다는 문구가 두 줄로 있다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home-hero h1')).toHaveText('arca')
  await expect(page.locator('.nav-item.active .nav-label')).toHaveText('홈')
  await expect(page.locator('.home-hero p')).toHaveText([
    '당신을 위한 도구상자',
    '파일과 입력한 내용은 이 기기 밖으로 나가지 않습니다',
  ])
  await expect(page.locator('.home-note')).toHaveText('앱으로 설치하거나 인터넷 없이 쓰려면 오프라인·설치를 보세요.')
})

test('홈·오프라인·404 모든 화면 맨 아래에 저작권 줄이 있다', { tag: '@core' }, async ({ page }) => {
  for (const url of ['/', '/offline', '/nothing']) {
    await page.goto(url)
    await expect(page.locator('main h1:visible'), url).toBeVisible()
    await expect(page.getByRole('contentinfo'), url).toHaveText('© 2026 arca. All rights reserved.')
  }
})

test('저작권 줄은 내용이 짧으면 창 아래에 붙고, 길면 본문 뒤에 놓여 가리지 않는다', async ({ page }) => {
  const box = () =>
    page.evaluate(() => {
      const footer = document.querySelector('.app > footer')!.getBoundingClientRect()
      const shell = document.querySelector('.shell')!.getBoundingClientRect()
      return { top: footer.top, bottom: footer.bottom, shellBottom: shell.bottom, height: innerHeight }
    })

  await page.setViewportSize({ width: 1440, height: 1200 })
  await page.goto('/nothing')
  await expect(page.locator('main h1')).toHaveText('없는 화면입니다')
  const short = await box()
  expect(short.bottom).toBe(short.height)

  // 내용보다 낮은 창
  await page.setViewportSize({ width: 1440, height: 200 })
  await page.goto('/')
  await expect(page.locator('main h1')).toHaveText('arca')
  const long = await box()
  expect(long.top).toBeGreaterThanOrEqual(long.shellBottom)
  expect(long.top).toBeGreaterThan(long.height)
})

test('없는 도구 주소는 홈으로 돌아갈 길을 준다', async ({ page }) => {
  const res = await page.goto('/tool/nope')
  expect(res!.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1, name: '없는 화면입니다' })).toBeVisible()
  await page.getByRole('link', { name: '홈으로' }).click()
  await expect(page.locator('.home-hero h1')).toHaveText('arca')
})

test('본문은 최대 폭을 넘지 않는다', async ({ page }) => {
  await page.setViewportSize({ width: 2200, height: 1000 })
  await page.goto('/')
  const width = await page.evaluate(
    () => document.querySelector('.shell')!.getBoundingClientRect().width,
  )
  expect(width).toBe(1440)
})

test('파비콘과 메타가 걸려 있다', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/favicon.svg',
  )
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveCount(1)
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#5b46e8')

  // 링크만 걸고 파일이 없으면 의미가 없다
  for (const path of ['/favicon.svg', '/favicon-96.png', '/apple-touch-icon.png']) {
    const res = await page.request.get(path)
    expect(res.status(), path).toBe(200)
  }
})

test.describe('청크를 받지 못할 때', () => {
  // 서비스 워커가 페이지를 맡으면 그 응답은 page.route 를 거치지 않는다(캐시에서 바로 나온다). 첫 방문이라 대개는 맡기 전에
  // 청크를 요청하지만, 그 경주에 기대면 가끔 막기가 빗나가 테스트가 흔들린다. 이 테스트는 "청크 요청이 실패하면" 만 보면
  // 되므로 서비스 워커를 끈다. 서비스 워커가 있을 때의 오프라인 동작은 pwa.spec.ts 가 본다
  test.use({ serviceWorkers: 'block' })

  test('lazy 청크를 받지 못하면 빈 화면 대신 안내가 뜬다', async ({ page }) => {
    // lazy 로 나눠 받는 구조라 네트워크가 끊기면 실제로 일어나는 상황이다
    await page.route('**/OfflinePage-*.js', (route) => route.abort())
    await page.goto('/offline')

    await expect(page.locator('.crash')).toBeVisible()
    await expect(page.getByRole('button', { name: '새로고침' })).toBeVisible()
    await expect(page.getByRole('link', { name: '홈으로' })).toBeVisible()
  })

  test('오프라인에서 실패하면 연결을 확인하라고 안내한다', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.home-hero h1')).toBeVisible()
    await page.evaluate(() => Object.defineProperty(navigator, 'onLine', { get: () => false }))
    await page.route('**/OfflinePage-*.js', (route) => route.abort())
    await page.locator('.home-note').getByRole('link', { name: '오프라인·설치' }).click()
    await expect(page.locator('.crash')).toContainText('네트워크가 끊겨')
  })
})

test.describe('테마', () => {
  test('시스템 설정을 따라가고, 고른 값은 새로고침해도 남는다', { tag: '@core' }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')

    const toggle = page.locator('.theme-toggle')
    const html = page.locator('html')
    await expect(page.locator('.theme-label')).toHaveText('시스템')
    await expect(html).toHaveAttribute('data-theme', 'light')

    // 시스템 모드에서는 OS 설정 변화를 즉시 따라간다
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(html).toHaveAttribute('data-theme', 'dark')

    // 시스템 → 라이트 → 다크 순환
    await toggle.click()
    await expect(page.locator('.theme-label')).toHaveText('라이트')
    await expect(html).toHaveAttribute('data-theme', 'light')

    await toggle.click()
    await expect(page.locator('.theme-label')).toHaveText('다크')
    await expect(html).toHaveAttribute('data-theme', 'dark')

    await page.reload()
    await expect(page.locator('.theme-label')).toHaveText('다크')
    await expect(html).toHaveAttribute('data-theme', 'dark')
  })

  test('다크에서 실제로 배경색이 바뀐다', { tag: '@core' }, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto('/')
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)

    await page.locator('.theme-toggle').click() // 라이트
    await page.locator('.theme-toggle').click() // 다크
    const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor)

    expect(dark).not.toBe(light)
    expect(dark).toBe('rgb(19, 19, 22)')
  })
})

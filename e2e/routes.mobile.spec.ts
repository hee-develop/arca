import { expect, test, type Page } from '@playwright/test'

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

// 도구를 더하면 그 주소(`/tool/{id}`, 추가 탭)를 여기에도 넣는다
const PATHS = ['/', '/about', '/offline', '/nothing']

test('좁은 화면에서 모든 주소가 가로로 넘치지 않는다', { tag: '@core' }, async ({ page }) => {
  for (const path of PATHS) {
    await page.goto(path)
    await expect(page.locator('main h1'), path).toBeAttached()
    expect(await overflow(page), path).toBeLessThanOrEqual(0)
  }
})

test.describe('JS 를 끈 상태', () => {
  test.use({ javaScriptEnabled: false })

  test('정적 본문도 가로로 넘치지 않는다', async ({ page }) => {
    for (const path of PATHS) {
      await page.goto(path)
      expect(await overflow(page), path).toBeLessThanOrEqual(0)
    }
  })
})

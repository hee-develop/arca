import { expect, test } from '@playwright/test'

test('홈이 화면 폭 안에 들어온다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home-hero h1')).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('좁은 화면에서도 저작권 줄이 있고 옆으로 넘치지 않는다', { tag: '@core' }, async ({ page }) => {
  for (const url of ['/', '/offline', '/nothing']) {
    await page.goto(url)
    await expect(page.locator('main h1:visible'), url).toBeVisible()
    const footer = page.getByRole('contentinfo')
    await footer.scrollIntoViewIfNeeded()
    await expect(footer, url).toBeInViewport()
    await expect(footer, url).toHaveText('© 2026 arca. All rights reserved.')
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow, url).toBeLessThanOrEqual(0)
  }
})

test('내용이 짧은 화면에서도 본문은 칩 줄 바로 아래에서 시작하고 저작권 줄은 창 아래에 있다', async ({ page }) => {
  await page.goto('/nothing')
  await expect(page.locator('main h1')).toHaveText('없는 화면입니다')
  const box = await page.evaluate(() => ({
    gap: document.querySelector('main h1')!.getBoundingClientRect().top - document.querySelector('.sidebar')!.getBoundingClientRect().bottom,
    footerBottom: document.querySelector('.app > footer')!.getBoundingClientRect().bottom,
    height: innerHeight,
  }))
  expect(box.gap).toBeLessThan(40)
  expect(box.footerBottom).toBe(box.height)
})

import { expect, test } from '@playwright/test'

/*
 * 도구가 하나도 없는 동안의 화면. 첫 도구를 더하는 PR 에서 이 파일을 지우고, 도구 목록(그룹·순서·카드)을 보는 테스트로 바꾼다.
 */

test('홈에는 빈 상태 문구 하나만 있고, 사이드바에는 홈만 있다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home .empty')).toHaveText('도구를 준비하고 있습니다')
  await expect(page.locator('.home-group')).toHaveCount(0)
  await expect(page.locator('.tool-card')).toHaveCount(0)
  await expect(page.locator('.sidebar .nav-group')).toHaveCount(0)
  await expect(page.locator('.sidebar .nav-item')).toHaveText(['홈'])
})

test('JS 를 끈 홈에도 같은 빈 상태 문구가 있고, 빈 그룹 머리글이 없다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('.home .empty')).toHaveText('도구를 준비하고 있습니다')
  await expect(page.locator('.home-group, .nav-group')).toHaveCount(0)
  await context.close()
})

test('오프라인 화면은 도구 이야기와 받기 버튼 없이, 앱 화면이 저장됐다고만 알린다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/offline')
  await expect(page.locator('.shell-status')).toHaveAttribute('data-sw', 'ready')
  await expect(page.locator('.shell-status')).toHaveText('앱 화면은 자동으로 저장돼 있어, 인터넷이 끊겨도 열립니다.')
  await expect(page.locator('.packs, .pack-row')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /받기|지우기/ })).toHaveCount(0)
})

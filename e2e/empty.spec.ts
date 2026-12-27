import { expect, test } from '@playwright/test'

/*
 * 도구가 하나도 없는 동안의 화면. 첫 도구를 더하는 PR 에서 이 파일을 지우고, 도구 목록(그룹·검색·고정·색인 행)을 보는 테스트로 바꾼다.
 */

test('도구가 없으면 홈에 카테고리 바·색인 행·빈 안내 문구가 없다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.home .empty')).toHaveCount(0)
  await expect(page.locator('.home-controls')).toHaveCount(0)
  await expect(page.locator('.index-row')).toHaveCount(0)
})

test('JS 를 끈 홈에도 색인 행과 빈 안내 문구가 없다', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await context.newPage()
  await page.goto('/')
  await expect(page.locator('.home .empty')).toHaveCount(0)
  await expect(page.locator('.index-row')).toHaveCount(0)
  await context.close()
})

test('앱 설치 화면은 도구 이야기와 받기 버튼 없이, 앱 화면이 저장됐다고만 알린다', { tag: '@core' }, async ({ page }) => {
  await page.goto('/offline')
  await expect(page.locator('.shell-status')).toHaveAttribute('data-sw', 'ready')
  await expect(page.locator('.shell-status')).toHaveText('앱 화면은 자동으로 저장돼 있어, 인터넷이 끊겨도 열립니다.')
  await expect(page.locator('.packs, .pack-row')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /받기|지우기/ })).toHaveCount(0)
})

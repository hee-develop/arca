import { expect, test } from '@playwright/test'

/** 좁은 폰에서도 상단바가 한 줄에 들어가고, 앱 설치 링크가 글자까지 그대로 보인다 */

test('좁은 폰에서도 상단바가 넘치지 않고, 앱 설치 링크로 설치 화면에 들어갈 수 있다', async ({ page }) => {
  await page.goto('/')

  const link = page.locator('.appbar').getByRole('link', { name: '앱 설치' })
  await expect(link).toBeVisible()
  await expect(link).toContainText('앱 설치')

  // 상단바 안의 모든 버튼이 화면 안에 있다(가로로 밀리거나 잘리지 않는다)
  const overflow = await page.evaluate(() => {
    const bar = document.querySelector('.appbar')!
    const right = window.innerWidth
    return {
      scroll: document.documentElement.scrollWidth - window.innerWidth,
      outside: [...bar.querySelectorAll('a, button')].filter((el) => el.getBoundingClientRect().right > right).length,
    }
  })
  expect(overflow).toEqual({ scroll: 0, outside: 0 })

  await link.click()
  await expect(page.getByRole('heading', { level: 1, name: '앱 설치' })).toBeVisible()
})

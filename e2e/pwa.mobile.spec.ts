import { expect, test } from '@playwright/test'

/** 좁은 폰에서도 상단바가 한 줄에 들어가고, 오프라인·설치 링크는 아이콘만 남는다 */

const fireInstallPrompt = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true }) as Event & Record<string, unknown>
    event.prompt = () => Promise.resolve()
    event.userChoice = Promise.resolve({ outcome: 'dismissed' })
    window.dispatchEvent(event)
  })

test('앱 설치 버튼이 떠도 상단바가 넘치지 않고, 오프라인 링크는 아이콘만 보여도 이름이 있다', async ({ page }) => {
  await page.goto('/')
  await fireInstallPrompt(page)
  await expect(page.locator('.appbar .install-btn')).toBeVisible()

  const link = page.getByRole('link', { name: '오프라인·설치' }).first()
  await expect(link).toBeVisible()
  await expect(page.locator('.appbar-link-label')).toBeHidden()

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
  await expect(page.getByRole('heading', { level: 1, name: '오프라인·설치' })).toBeVisible()
  await expect(page.locator('.offline-install')).toBeVisible()
})

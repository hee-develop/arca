/**
 * public/favicon.svg 에서 파비콘·PWA 아이콘 PNG 5종과 공유 미리보기 그림(og.png, 1200×630)을 뽑는다. 마크를 고치면 `npm run icons` 로 다시 만든다.
 *
 * - 둥근 타일 버전(svg): favicon-96.png(96), icon-192.png(192), icon-512.png(512). 모서리 바깥은 투명
 * - 풀블리드 정사각 버전(fullBleed): apple-touch-icon.png(180), icon-maskable-512.png(512).
 *   클립 반경을 0 으로 풀고 바깥 림 테두리(#arca-rim)를 빼서 가장자리까지 채운다(중앙 걸쇠는 이미 안전 영역 안)
 *
 * 그림은 Playwright 의 Chromium 으로 그린다. 이미 E2E 에 쓰는 도구라 의존성이 늘지 않고, 같은 입력이면 같은 PNG 가 나온다.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const svg = readFileSync(`${publicDir}favicon.svg`, 'utf8')

const CLIP_RECT = /<rect width="64" height="64" rx="8"\/>/
const RIM = /\s*<rect id="arca-rim"[^>]*\/>/
if (!CLIP_RECT.test(svg)) {
  throw new Error('favicon.svg 의 클립 rect(rx="8")를 찾지 못했습니다. scripts/icons.mjs 를 함께 고쳐 주세요')
}
if (!RIM.test(svg)) {
  throw new Error('favicon.svg 의 #arca-rim rect 를 찾지 못했습니다. scripts/icons.mjs 를 함께 고쳐 주세요')
}

const fullBleed = svg
  .replace(CLIP_RECT, '<rect width="64" height="64" rx="0"/>')
  .replace(RIM, '')

const targets = [
  { file: 'favicon-96.png', size: 96, source: svg },
  { file: 'icon-192.png', size: 192, source: svg },
  { file: 'icon-512.png', size: 512, source: svg },
  { file: 'apple-touch-icon.png', size: 180, source: fullBleed },
  { file: 'icon-maskable-512.png', size: 512, source: fullBleed },
]

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  for (const { file, size, source } of targets) {
    await page.setViewportSize({ width: size, height: size })
    const src = `data:image/svg+xml;base64,${Buffer.from(source).toString('base64')}`
    await page.setContent(
      `<html><body style="margin:0;background:transparent"><img src="${src}" width="${size}" height="${size}" style="display:block"></body></html>`,
    )
    await page.locator('img').evaluate((img) => img.decode())
    await page.screenshot({ path: `${publicDir}${file}`, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } })
    console.log(`public/${file} (${size}×${size})`)
  }

  // 공유 미리보기. 글꼴은 이 컴퓨터의 것을 쓴다(맥에서 뽑아 커밋한다)
  await page.setViewportSize({ width: 1200, height: 630 })
  const mark = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  await page.setContent(
    `<html lang="ko"><body style="margin:0;width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;background:#f5f3ee;color:#141413;font-family:'Pretendard',-apple-system,'Apple SD Gothic Neo',sans-serif">` +
      `<img src="${mark}" width="156" height="156"><div style="font-family:Georgia,'Times New Roman',serif;font-size:92px;font-weight:400;letter-spacing:-0.01em;line-height:1">arca</div>` +
      `<div style="width:48px;height:2px;background:#16653c"></div>` +
      `<div style="font-size:30px;color:#6e6c66">파일과 입력한 내용은 이 기기 밖으로 나가지 않습니다</div></body></html>`,
  )
  await page.locator('img').evaluate((img) => img.decode())
  await page.screenshot({ path: `${publicDir}og.png` })
  console.log('public/og.png (1200×630)')
} finally {
  await browser.close()
}

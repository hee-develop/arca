import { describe, expect, it } from 'vitest'
import { detectIos, installMode } from './pwa'

const UA = {
  iphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
  // iPadOS 13+ Safari 는 맥과 같은 UA 를 보낸다
  ipadDesktop:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',
  android:
    'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36',
}

describe('detectIos', () => {
  it('iPhone 은 UA 로, 맥 UA 를 쓰는 iPad 는 터치 지점 수로 가린다', () => {
    expect(detectIos(UA.iphone, 5)).toBe(true)
    expect(detectIos(UA.ipadDesktop, 5)).toBe(true)
    expect(detectIos(UA.ipadDesktop, 0)).toBe(false) // 진짜 맥
    expect(detectIos(UA.android, 5)).toBe(false)
  })
})

describe('installMode', () => {
  it('설치됨이 가장 앞서고, 그다음 설치 창, 그다음 iOS 안내', () => {
    expect(installMode({ installed: true, canPrompt: true, ios: true })).toBe('installed')
    expect(installMode({ installed: false, canPrompt: true, ios: false })).toBe('prompt')
    expect(installMode({ installed: false, canPrompt: false, ios: true })).toBe('ios')
    expect(installMode({ installed: false, canPrompt: false, ios: false })).toBe('none')
  })
})

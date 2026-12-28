import { afterEach, describe, expect, it } from 'vitest'
import { loadTheme, saveTheme } from './useTheme'

const originalDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

function restoreStorage() {
  if (originalDescriptor) Object.defineProperty(globalThis, 'localStorage', originalDescriptor)
  else delete (globalThis as Record<string, unknown>).localStorage
}

function setMemoryStorage() {
  const mem = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => void mem.set(k, v),
      removeItem: (k: string) => void mem.delete(k),
    },
  })
  return mem
}

describe('loadTheme / saveTheme', () => {
  afterEach(restoreStorage)

  it('저장한 테마를 다시 읽고, 비어 있거나 모르는 값이면 system 을 돌려준다', () => {
    const mem = setMemoryStorage()
    expect(loadTheme()).toBe('system')

    saveTheme('dark')
    expect(loadTheme()).toBe('dark')

    saveTheme('light')
    expect(loadTheme()).toBe('light')

    mem.set('toolbox.theme', 'sepia')
    expect(loadTheme()).toBe('system')
  })

  it('localStorage 가 막혀 있어도 예외 없이 system 을 돌려주고 저장도 실패하지 않는다', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError')
      },
    })
    expect(loadTheme()).toBe('system')
    expect(() => saveTheme('dark')).not.toThrow()
  })

  it('localStorage.setItem 이 예외를 던져도 저장이 크래시하지 않는다', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: () => 'light',
        setItem() {
          throw new DOMException('Quota exceeded', 'QuotaExceededError')
        },
        removeItem: () => {},
      },
    })
    expect(loadTheme()).toBe('light')
    expect(() => saveTheme('dark')).not.toThrow()
  })
})

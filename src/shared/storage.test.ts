import { afterEach, describe, expect, it } from 'vitest'
import { load, store } from './storage'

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

describe('storage', () => {
  afterEach(restoreStorage)

  it('값을 저장하고 다시 읽으며, null 을 넘기면 지운다', () => {
    const mem = setMemoryStorage()
    expect(load('k')).toBeNull()
    store('k', 'v')
    expect(load('k')).toBe('v')
    store('k', null)
    expect(load('k')).toBeNull()
    expect(mem.size).toBe(0)
  })

  it('localStorage 접근 자체가 막혀 예외를 던져도 null 을 돌려주고 저장은 건너뛴다', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Storage is blocked', 'SecurityError')
      },
    })
    expect(load('k')).toBeNull()
    expect(() => store('k', 'v')).not.toThrow()
    expect(() => store('k', null)).not.toThrow()
  })

  it('getItem·setItem·removeItem 이 예외를 던져도 안전하게 건너뛴다', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem() {
          throw new DOMException('Blocked', 'SecurityError')
        },
        setItem() {
          throw new DOMException('Quota exceeded', 'QuotaExceededError')
        },
        removeItem() {
          throw new DOMException('Blocked', 'SecurityError')
        },
      },
    })
    expect(load('k')).toBeNull()
    expect(() => store('k', 'v')).not.toThrow()
    expect(() => store('k', null)).not.toThrow()
  })
})

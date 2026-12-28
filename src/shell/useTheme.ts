import { useCallback, useEffect, useState } from 'react'
import { load, store } from '../shared/storage'

export type ThemeMode = 'system' | 'light' | 'dark'
export type Resolved = 'light' | 'dark'

const KEY = 'toolbox.theme'
const ORDER: ThemeMode[] = ['system', 'light', 'dark']

export function loadTheme(): ThemeMode {
  const v = load(KEY)
  return v === 'light' || v === 'dark' || v === 'system' ? v : 'system'
}

export function saveTheme(mode: ThemeMode) {
  store(KEY, mode)
}

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

/**
 * 시스템/라이트/다크 3상태. 실제 적용은 <html data-theme> 한 곳에서만 일어난다.
 * CSS 미디어쿼리로 나누지 않는 이유는 "시스템"과 "명시적 라이트"를 구분해야 하기 때문이다.
 */
export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(loadTheme)
  const [resolved, setResolved] = useState<Resolved>(() =>
    mode === 'system' ? (prefersDark() ? 'dark' : 'light') : mode,
  )

  useEffect(() => {
    const apply = () => {
      const next: Resolved = mode === 'system' ? (prefersDark() ? 'dark' : 'light') : mode
      setResolved(next)
      document.documentElement.dataset.theme = next
    }
    apply()
    saveTheme(mode)
    if (mode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [mode])

  const cycle = useCallback(() => {
    setMode((m) => ORDER[(ORDER.indexOf(m) + 1) % ORDER.length])
  }, [])

  return { mode, resolved, setMode, cycle }
}

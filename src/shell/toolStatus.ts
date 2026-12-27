import { useSyncExternalStore } from 'react'

/**
 * 도구가 껍데기에 알리는 "지금 상태". 사이드바 배지와 화면 알림이 이것을 읽는다.
 * 도구끼리 서로를 import 하지 않고 이 작은 저장소만 거친다(껍데기가 도구를 알 필요도 없다).
 */
export type ToolStatus = {
  /** 사이드바 도구 이름 옆에 붙는 짧은 글자(실행 중 개수, ⏰ 등) */
  badge?: string
  /** 배지를 스크린리더에 읽어 줄 문장 */
  label?: string
  /** alert 면 배지가 눈에 띄는 색이 된다 */
  tone?: 'normal' | 'alert'
  /**
   * 그 도구가 보이지 않는 동안 화면 아래에 띄울 알림. onAck 이 있으면 "확인" 버튼이 생긴다.
   * (그 도구가 활성이면 이미 화면에 보이므로 띄우지 않는다)
   */
  notice?: { message: string; onAck?: () => void }
}

type Statuses = Readonly<Record<string, ToolStatus>>

let state: Statuses = {}
const listeners = new Set<() => void>()

const same = (a: ToolStatus | undefined, b: ToolStatus) =>
  !!a &&
  a.badge === b.badge &&
  a.label === b.label &&
  a.tone === b.tone &&
  a.notice?.message === b.notice?.message &&
  a.notice?.onAck === b.notice?.onAck

/**
 * 상태를 바꾼다. null 이면 지운다. 같은 값이면 아무것도 하지 않는다 — 타이머는 매초 다시 그려지는데,
 * 그때마다 사이드바까지 다시 그리게 할 이유가 없다.
 */
export function setToolStatus(id: string, status: ToolStatus | null) {
  if (status === null) {
    if (!(id in state)) return
    const { [id]: _removed, ...rest } = state
    void _removed
    state = rest
  } else {
    if (same(state[id], status)) return
    state = { ...state, [id]: status }
  }
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const getSnapshot = () => state

export const useAllToolStatus = (): Statuses => useSyncExternalStore(subscribe, getSnapshot)

export const useToolStatus = (id: string): ToolStatus | undefined => useAllToolStatus()[id]

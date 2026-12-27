import { useSyncExternalStore } from 'react'

/**
 * 설치(홈 화면에 추가)와 서비스 워커 상태. 껍데기 청크에 들어가므로 가볍게 둔다 — 오프라인 팩 로직은 offline.ts 에 따로 있다.
 *
 * beforeinstallprompt 는 페이지가 뜨자마자 한 번 오고 다시 오지 않는다. 그래서 React 가 그리기 전에(main.tsx 에서)
 * startPwa() 로 붙잡아 둔다. 화면은 이 모듈의 작은 저장소만 구독한다.
 */

/** Chrome·Edge·안드로이드가 주는 설치 이벤트. 표준 타입에 없어 필요한 만큼만 적는다 */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type SwState =
  /** 개발 서버이거나 서비스 워커를 못 쓰는 브라우저 */
  | 'off'
  /** 앱 화면을 저장하는 중(첫 방문) */
  | 'installing'
  /** 앱 화면과 가벼운 도구가 저장돼 오프라인에서 열린다 */
  | 'ready'
  | 'failed'

export type PwaState = {
  sw: SwState
  /** 새 버전이 받아져 기다리는 중. 사용자가 새로고침을 누르기 전에는 넘어가지 않는다 */
  updateReady: boolean
  /** beforeinstallprompt 를 붙잡아 둬서 설치 창을 띄울 수 있다 */
  canPrompt: boolean
  /** 설치된 앱(standalone)으로 열려 있거나 방금 설치했다 */
  installed: boolean
  /** iPhone·iPad. 설치 창을 코드로 띄울 수 없어 공유 메뉴 안내를 보여 준다 */
  ios: boolean
}

export type InstallMode = 'installed' | 'prompt' | 'ios' | 'none'

/** iPadOS 13+ 의 Safari 는 맥 UA 를 쓰므로 터치 지점 수로 가른다(맥에는 터치스크린이 없다) */
export const detectIos = (userAgent: string, maxTouchPoints: number) =>
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)

/** 설치 영역에 무엇을 보여 줄지. 설치됨이 가장 앞선다 — 설치된 앱 안에서 다시 설치하라고 할 이유가 없다 */
export function installMode(s: Pick<PwaState, 'installed' | 'canPrompt' | 'ios'>): InstallMode {
  if (s.installed) return 'installed'
  if (s.canPrompt) return 'prompt'
  if (s.ios) return 'ios'
  return 'none'
}

let state: PwaState = { sw: 'off', updateReady: false, canPrompt: false, installed: false, ios: false }
const listeners = new Set<() => void>()
const set = (patch: Partial<PwaState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

let deferred: InstallPromptEvent | null = null
let registration: ServiceWorkerRegistration | null = null
let reloadOnControllerChange = false

const standalone = () =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true

/** 설치 창을 띄운다. 이벤트는 한 번만 쓸 수 있어서, 거절해도 다시 띄우려면 브라우저가 이벤트를 새로 줘야 한다 */
export async function promptInstall() {
  const event = deferred
  if (!event) return
  deferred = null
  set({ canPrompt: false })
  await event.prompt()
  const { outcome } = await event.userChoice
  if (outcome === 'accepted') set({ installed: true })
}

/**
 * 기다리던 새 버전으로 넘어간다. 자동으로 하지 않는 이유: 도구에 쓰던 글·올려 둔 파일이 새로고침으로 날아갈 수 있어서,
 * 사용자가 누를 때만 넘어간다. 새 서비스 워커가 자리를 잡으면(controllerchange) 그때 새로고침한다.
 */
export function applyUpdate() {
  const waiting = registration?.waiting
  if (!waiting) return
  reloadOnControllerChange = true
  waiting.postMessage({ type: 'SKIP_WAITING' })
}

/** 탭을 오래 열어 두는 사람도 새 버전을 알 수 있게, 다시 볼 때 확인한다(한 시간에 한 번까지) */
const UPDATE_CHECK_MS = 60 * 60 * 1000

async function registerServiceWorker() {
  const base = import.meta.env.BASE_URL
  const sw = navigator.serviceWorker
  try {
    registration = await sw.register(`${base}sw.js`, { scope: base })
  } catch (error) {
    console.error('서비스 워커 등록 실패', error)
    set({ sw: 'failed' })
    return
  }
  const reg = registration
  const refresh = () =>
    set({
      sw: reg.active ? 'ready' : 'installing',
      // 컨트롤러가 없는 첫 설치는 "새 버전"이 아니다
      updateReady: !!reg.waiting && !!sw.controller,
    })
  const watch = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', refresh)
  watch(reg.installing)
  reg.addEventListener('updatefound', () => {
    watch(reg.installing)
    refresh()
  })
  refresh()

  // 첫 설치 때 clients.claim() 으로도 controllerchange 가 온다. 그때는 새로고침하지 않는다
  sw.addEventListener('controllerchange', () => {
    if (reloadOnControllerChange) location.reload()
    refresh()
  })

  let lastCheck = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - lastCheck < UPDATE_CHECK_MS) return
    lastCheck = Date.now()
    reg.update().catch(() => {})
  })
}

/** main.tsx 에서 그리기 전에 한 번 부른다 */
export function startPwa() {
  set({ installed: standalone(), ios: detectIos(navigator.userAgent, navigator.maxTouchPoints ?? 0) })

  window.addEventListener('beforeinstallprompt', (event) => {
    // 브라우저 기본 안내(미니 인포바)를 막고, 우리 버튼으로 띄운다
    event.preventDefault()
    deferred = event as InstallPromptEvent
    set({ canPrompt: true })
  })
  window.addEventListener('appinstalled', () => {
    deferred = null
    set({ canPrompt: false, installed: true })
  })
  window.matchMedia('(display-mode: standalone)').addEventListener('change', () => set({ installed: standalone() }))

  // 개발 서버에서는 등록하지 않는다. 저장된 옛 청크가 HMR 과 엉켜 고친 코드가 안 보이는 일이 생긴다
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  set({ sw: 'installing' })
  if (document.readyState === 'complete') void registerServiceWorker()
  else window.addEventListener('load', () => void registerServiceWorker(), { once: true })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const usePwa = (): PwaState => useSyncExternalStore(subscribe, () => state)

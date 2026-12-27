import { useSyncExternalStore } from 'react'
import { load, store } from '../shared/storage'

/**
 * "오프라인용으로 받기" — 도구가 쓰는 무거운 라이브러리를 사용자가 고른 도구만큼 받아 둔다.
 *
 * - 목록은 빌드가 내보낸 offline-packs.json(build/pwa-plan.ts)이다. 도구 id → 그 도구가 닿는 무거운 파일들
 * - 받은 파일은 `arca-packs` 캐시에 URL 그대로 넣는다. 서비스 워커는 앱 화면 캐시 다음으로 여기서 찾아 준다
 * - 고른 도구는 localStorage(`arca.offline.tools`)에 남는다. 앱을 열 때 온라인이면 맞춰 둔다(sync):
 *   새 빌드로 파일 이름(해시)이 바뀌었으면 새로 받고, 아무 도구도 쓰지 않는 옛 파일은 지운다
 *
 * 껍데기 청크가 아니라 따로 나뉜 청크다(오프라인 화면·ErrorBoundary·앱 시작 시 동기화가 import() 로 부른다).
 * 계산은 아래 순수 함수에 모아 단위 테스트로 고정한다.
 */

export type PackManifest = {
  version: string
  /** 파일 → 바이트 */
  files: Record<string, number>
  /** 도구 id → 그 도구에 필요한 무거운 파일 */
  tools: Record<string, string[]>
}

export const PACKS_CACHE = 'arca-packs'
const SELECTED_KEY = 'arca.offline.tools'

/* ------------------------------------------------------------------ 순수 계산 */

export type PackPlan = {
  /** 목록에 있는 것만 남긴 고른 도구(모르는 id 는 버린다 — 예전 빌드에만 있던 도구 등) */
  tools: string[]
  /** 고른 도구들이 쓰는 파일 전부 */
  needed: string[]
  /** 아직 없어서 받을 파일 */
  fetch: string[]
  /** 이미 있고 계속 쓸 파일 */
  keep: string[]
  /** 있지만 아무 도구도 쓰지 않아 지울 파일(고르지 않게 된 도구의 파일, 옛 빌드의 파일) */
  remove: string[]
}

/** 여러 도구가 쓰는 파일의 합집합. 순서는 처음 나온 순서 */
export function toolFiles(manifest: PackManifest, ids: readonly string[]): string[] {
  const out = new Set<string>()
  for (const id of ids) for (const f of manifest.tools[id] ?? []) out.add(f)
  return [...out]
}

/**
 * 고른 도구와 지금 저장된 파일로 무엇을 받고·두고·지울지 정한다. pdf-lib 처럼 두 도구가 함께 쓰는 파일은
 * 둘 중 하나라도 골라져 있으면 남는다 — 지우기는 "고른 도구 전체가 쓰는 파일" 바깥만 지운다.
 */
export function planPacks(manifest: PackManifest, selected: readonly string[], stored: Iterable<string>): PackPlan {
  const tools = [...new Set(selected)].filter((id) => id in manifest.tools)
  const needed = toolFiles(manifest, tools)
  const have = new Set(stored)
  const need = new Set(needed)
  return {
    tools,
    needed,
    fetch: needed.filter((f) => !have.has(f)),
    keep: needed.filter((f) => have.has(f)),
    remove: [...have].filter((f) => !need.has(f)),
  }
}

export const bytesOf = (manifest: PackManifest, files: Iterable<string>) => {
  let sum = 0
  for (const f of files) sum += manifest.files[f] ?? 0
  return sum
}

/** 이 도구들을 지금 받으면 더 받게 될 바이트(이미 저장된 파일은 뺀다) */
export const addedBytes = (manifest: PackManifest, ids: readonly string[], stored: ReadonlySet<string>) =>
  bytesOf(
    manifest,
    toolFiles(manifest, ids).filter((f) => !stored.has(f)),
  )

/** 용량 표시. 0 이 아닌데 0.0 으로 보이면 "안 받는다"로 읽히므로 최소 0.1 MB 로 올린다 */
export function formatMB(bytes: number): string {
  if (bytes <= 0) return '0 MB'
  const mb = Math.max(0.1, Math.round((bytes / 1024 / 1024) * 10) / 10)
  return `${mb.toFixed(1)} MB`
}

export type PackStatus = 'none' | 'loading' | 'partial' | 'stored'

export type PackView = {
  status: PackStatus
  /** 받는 중일 때 이 도구 파일 중 받은 비율(0~100, 내림) */
  percent: number
  fullBytes: number
  addBytes: number
}

/**
 * 도구 한 줄에 보여 줄 상태. 고른 도구만 "저장됨·받는 중"이 된다. 고르지 않았는데 파일이 우연히 다 있는 경우
 * (heic-to-jpg 를 고르지 않았지만 사진 → PDF 때문에 heic-to 가 있음)는 "받지 않음 · 추가 0 MB" 로 보인다.
 */
export function packView(
  manifest: PackManifest,
  id: string,
  s: { selected: readonly string[]; stored: ReadonlySet<string>; loading: Readonly<Record<string, number>>; busy: boolean },
): PackView {
  const files = manifest.tools[id] ?? []
  const fullBytes = bytesOf(manifest, files)
  const addBytes = addedBytes(manifest, [id], s.stored)
  const received = files.reduce((sum, f) => sum + (s.stored.has(f) ? (manifest.files[f] ?? 0) : (s.loading[f] ?? 0)), 0)
  const percent = fullBytes ? Math.min(100, Math.floor((received / fullBytes) * 100)) : 100
  if (!s.selected.includes(id)) return { status: 'none', percent: 0, fullBytes, addBytes }
  if (addBytes === 0) return { status: 'stored', percent: 100, fullBytes, addBytes }
  return { status: s.busy ? 'loading' : 'partial', percent, fullBytes, addBytes }
}

export function parseSelected(raw: string | null): string[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** 목록의 경로(사이트 루트 기준)를 캐시 키와 같은 절대 URL 로 바꾼다 */
export function absolutize(manifest: PackManifest, base: string): PackManifest {
  const abs = (p: string) => new URL(p, base).href
  return {
    version: manifest.version,
    files: Object.fromEntries(Object.entries(manifest.files).map(([f, n]) => [abs(f), n])),
    tools: Object.fromEntries(Object.entries(manifest.tools).map(([id, fs]) => [id, fs.map(abs)])),
  }
}

/* ------------------------------------------------------------------ 상태와 실행 */

export type OfflineState = {
  /** 목록을 읽는 중 / 쓸 수 없음(개발 서버·캐시 API 없음) / 준비됨 */
  phase: 'loading' | 'unavailable' | 'ready'
  manifest: PackManifest | null
  selected: string[]
  stored: ReadonlySet<string>
  /** 받는 중인 파일의 지금까지 받은 바이트 */
  loading: Readonly<Record<string, number>>
  busy: boolean
  error: string | null
}

let state: OfflineState = {
  phase: 'loading',
  manifest: null,
  selected: [],
  stored: new Set(),
  loading: {},
  busy: false,
  error: null,
}
const listeners = new Set<() => void>()
const set = (patch: Partial<OfflineState>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}

const base = () => new URL(import.meta.env.BASE_URL, location.href).href
const hasCaches = () => typeof caches !== 'undefined'

/** 지금 떠 있는 빌드의 목록. 서비스 워커가 앱 화면과 함께 저장해 두므로 오프라인에서도 읽힌다 */
async function fetchManifest(): Promise<PackManifest | null> {
  try {
    const res = await fetch(`${base()}offline-packs.json`)
    if (!res.ok) return null
    const raw = (await res.json()) as PackManifest
    if (!raw || typeof raw.files !== 'object' || typeof raw.tools !== 'object') return null
    return absolutize(raw, base())
  } catch {
    return null
  }
}

const storedUrls = async (cache: Cache) => new Set((await cache.keys()).map((r) => r.url))

let initPromise: Promise<void> | null = null
/** 목록·저장된 파일·고른 도구를 한 번 읽어 둔다 */
export function init() {
  initPromise ??= (async () => {
    const selected = parseSelected(load(SELECTED_KEY))
    const manifest = hasCaches() ? await fetchManifest() : null
    if (!manifest) {
      set({ phase: 'unavailable', selected })
      return
    }
    let stored: ReadonlySet<string> = new Set()
    try {
      stored = await storedUrls(await caches.open(PACKS_CACHE))
    } catch {
      /* 저장소가 막힌 환경 — 목록만 보여 준다 */
    }
    set({ phase: 'ready', manifest, selected, stored })
  })()
  return initPromise
}

/** 진행률을 너무 자주 그리지 않도록 이 간격(ms)마다만 알린다 */
const PROGRESS_MS = 100

async function fetchInto(cache: Cache, url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, cache: 'no-store' })
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
  const reader = res.body.getReader()
  const chunks: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  let shown = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    received += value.byteLength
    if (performance.now() - shown > PROGRESS_MS) {
      shown = performance.now()
      set({ loading: { ...state.loading, [url]: received } })
    }
  }
  const type = res.headers.get('content-type') ?? ''
  const blob = new Blob(chunks, { type })
  // 받은 그대로의 헤더(Vary 등)를 옮기지 않고 필요한 것만 둔다. 서비스 워커가 이 응답을 그대로 돌려준다
  await cache.put(url, new Response(blob, { headers: { 'content-type': type, 'content-length': String(blob.size) } }))
}

async function run(signal: AbortSignal) {
  const manifest = state.manifest
  if (!manifest) return
  try {
    const cache = await caches.open(PACKS_CACHE)
    const plan = planPacks(manifest, state.selected, await storedUrls(cache))
    for (const url of plan.remove) await cache.delete(url)
    set({ stored: new Set(plan.keep), error: null })
    if (plan.fetch.length === 0) return

    set({ busy: true })
    for (const url of plan.fetch) {
      if (signal.aborted) return
      await fetchInto(cache, url, signal)
      const { [url]: _done, ...rest } = state.loading
      void _done
      set({ stored: new Set([...state.stored, url]), loading: rest })
    }
  } catch (error) {
    if (signal.aborted) return
    console.error('오프라인용 파일 받기 실패', error)
    set({ error: '일부 파일을 받지 못했습니다. 인터넷 연결을 확인한 뒤 다시 받아 주세요.' })
  } finally {
    set({ busy: false, loading: {} })
  }
}

let controller: AbortController | null = null
let chain: Promise<void> = Promise.resolve()

/**
 * 고른 도구에 맞게 캐시를 맞춘다. 도중에 다시 불리면(받는 중에 지우기 등) 하던 것을 멈추고 새 선택으로 다시 계산한다.
 * 실행은 한 줄로 세운다 — 둘이 겹쳐 돌면 한쪽이 지운 파일을 다른 쪽이 "있다"고 믿는다. 줄에서 기다리는 동안 더 새 요청이
 * 오면 그 실행은 건너뛴다(어차피 실행할 때의 선택을 읽으니 마지막 것 하나면 된다).
 * 이미 다 받은 파일은 캐시에 있으니 다시 받지 않는다 — 멈추면 받던 파일 하나만 버려진다.
 */
function apply(): Promise<void> {
  controller?.abort()
  const mine = new AbortController()
  controller = mine
  chain = chain.then(() => (mine.signal.aborted ? undefined : run(mine.signal)))
  return chain
}

function select(next: string[]) {
  set({ selected: next })
  store(SELECTED_KEY, next.length ? JSON.stringify(next) : null)
}

export async function download(ids: readonly string[]) {
  await init()
  select([...new Set([...state.selected, ...ids])])
  // 저장 공간이 부족할 때 브라우저가 이 사이트의 캐시를 먼저 지우지 않게 부탁한다(거절돼도 받기는 된다)
  navigator.storage?.persist?.().catch(() => {})
  await apply()
}

export async function remove(ids: readonly string[]) {
  await init()
  select(state.selected.filter((id) => !ids.includes(id)))
  await apply()
}

export const downloadAll = async () => {
  await init()
  await download(Object.keys(state.manifest?.tools ?? {}))
}

export const removeAll = async () => {
  await init()
  select([])
  await apply()
}

export const dismissError = () => set({ error: null })

/**
 * 앱을 열 때 한 번(main.tsx). 오프라인이거나, 고른 도구도 저장된 파일도 없으면 아무것도 하지 않는다 —
 * 대부분의 방문에서 목록 요청 하나도 더 하지 않게 하려는 것이다. 실패해도 앱에는 영향이 없다.
 */
export async function syncPacks() {
  try {
    if (!hasCaches() || !navigator.onLine) return
    if (parseSelected(load(SELECTED_KEY)).length === 0 && !(await caches.has(PACKS_CACHE))) return
    await init()
    if (state.phase === 'ready') await apply()
  } catch (error) {
    console.error('오프라인용 파일 맞추기 실패', error)
  }
}

/**
 * 이 도구가 오프라인용 목록에 있는데 파일이 다 저장돼 있지 않은가. ErrorBoundary 가 오프라인에서 도구를 열지 못했을 때
 * "받아 두지 않았다"고 알려 줄지 정하는 데 쓴다. 목록에 없는 도구(가벼운 도구)면 false.
 */
export async function isPackMissing(id: string): Promise<boolean> {
  if (!hasCaches()) return false
  const manifest = await fetchManifest()
  const files = manifest?.tools[id]
  if (!files) return false
  const stored = await storedUrls(await caches.open(PACKS_CACHE))
  return files.some((f) => !stored.has(f))
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useOffline = (): OfflineState => useSyncExternalStore(subscribe, () => state)

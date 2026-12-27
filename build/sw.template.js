/* arca 서비스 워커 — build/pwa-plugin.ts 가 빌드할 때 아래 두 값을 채워 dist/sw.js 로 낸다. 직접 고치지 말고 이 파일을 고친다. */
// 자리표시는 그 자체로 올바른 JS 로 둔다(문자열·빈 배열). 맨 이름(__VERSION__)으로 두면 편집기가 "없는 이름"으로 표시한다
const VERSION = '__VERSION__'
const PRECACHE = /* __PRECACHE__ */ []

/*
 * 캐시는 둘이다.
 * - arca-shell-{VERSION}: 앱 화면과 가벼운 도구 전부. 설치할 때 통째로 받고, 빌드가 바뀌면 새 이름으로 다시 받는다.
 * - arca-packs: 사용자가 "오프라인용으로 받기"로 고른 무거운 라이브러리. 페이지(src/shell/offline.ts)가 채우고 지운다.
 * 응답을 보는 대로 아무거나 캐시하지 않는다 — 무엇이 저장됐는지 페이지가 정확히 알아야 지우기·용량 표시가 맞는다.
 */
const SHELL = `arca-shell-${VERSION}`
const PACKS = 'arca-packs'

const scoped = (path) => new URL(path, self.registration.scope).href

self.addEventListener('install', (event) => {
  // 브라우저 HTTP 캐시에 남은 옛 index.html 을 담지 않도록 네트워크에서 새로 받는다.
  // skipWaiting 은 하지 않는다 — 열린 탭이 옛 청크로 도는 중에 새 버전이 끼어들면 lazy 청크가 어긋난다
  event.waitUntil(
    caches.open(SHELL).then((cache) => cache.addAll(PRECACHE.map((p) => new Request(scoped(p), { cache: 'reload' })))),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('arca-shell-') && key !== SHELL) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

// ignoreVary: 정적 서버가 `Vary: Origin` 을 붙이는데, 설치 때 받은 요청에는 Origin 이 없고 페이지의 모듈 스크립트 요청
// (crossorigin)에는 있다. Vary 를 따지면 저장해 둔 청크가 하나도 맞지 않아 오프라인에서 화면이 뜨지 않는다(실제로 겪었다)
const MATCH = { ignoreVary: true }

async function fromCaches(request) {
  const shell = await caches.open(SHELL)
  const hit = await shell.match(request, MATCH)
  if (hit) return hit
  return (await caches.open(PACKS)).match(request, MATCH)
}

/**
 * 주소마다 HTML 이 있다. 쿼리와 끝 슬래시를 뗀 주소로 저장된 페이지를 찾고, 없으면 네트워크로 보낸다(없는 주소는
 * 온라인에서 404 가 나와야 한다). 네트워크도 안 되면 홈 문서를 준다 — 앱이 뜨면 주소를 보고 화면을 고른다.
 */
async function navigate(request) {
  const url = new URL(request.url)
  const cache = await caches.open(SHELL)
  const path = url.pathname.replace(/\/+$/, '')
  const hit = await cache.match(url.origin + (path || '/'), MATCH)
  if (hit) return hit
  try {
    return await fetch(request)
  } catch (error) {
    const home = await cache.match(scoped('./'), MATCH)
    if (home) return home
    throw error
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  if (new URL(request.url).origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(navigate(request))
    return
  }

  event.respondWith(fromCaches(request).then((hit) => hit ?? fetch(request)))
})

self.addEventListener('message', (event) => {
  // 페이지의 "새로고침" 버튼만 이걸 보낸다. 사용자가 고르기 전에는 새 버전으로 넘어가지 않는다
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting()
})

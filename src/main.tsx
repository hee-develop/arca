import React from 'react'
import ReactDOM from 'react-dom/client'
import { flushSync } from 'react-dom'
import App from './App'
import { startPwa } from './shell/pwa'
import { startRouting } from './shell/useRoute'
import './styles/tokens.css'
import './styles/base.css'
import './styles/shell.css'

// 설치 이벤트(beforeinstallprompt)는 뜨자마자 한 번만 오므로 그리기 전에 붙잡는다. 서비스 워커 등록도 여기서(빌드에서만)
startPwa()
// 예전 해시 주소는 그리기 전에 새 주소로 바꾼다
startRouting()

// 오프라인용으로 받아 둔 도구가 있으면, 새 빌드로 바뀐 파일을 받고 옛 파일을 지운다. 화면이 다 뜬 뒤에 하고, 실패해도 앱은 그대로다.
// 서비스 워커가 없는 곳(개발 서버 등)에서는 받아 둬도 쓸 수 없으니 하지 않는다
if (import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window) {
  window.addEventListener('load', () => void import('./shell/offline').then((m) => m.syncPacks()).catch(() => {}), { once: true })
}

const root = ReactDOM.createRoot(document.getElementById('root')!)
// 빌드가 넣어 둔 정적 본문을 이 스크립트 안에서 바로 갈아 끼운다(문서의 load 뒤까지 옛 본문이 남지 않게)
flushSync(() =>
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  ),
)
// index.html 이 예전 해시 주소일 때 잠깐 가려 둔 것을 푼다
document.documentElement.classList.remove('legacy-hash')

import { useEffect, useState } from 'react'
import { APP_NAME } from '../config'
import { tools } from '../tools/registry'
import { ShareIcon } from './icons'
import {
  addedBytes,
  bytesOf,
  dismissError,
  download,
  downloadAll,
  formatMB,
  init,
  packView,
  remove,
  removeAll,
  useOffline,
  type OfflineState,
  type PackStatus,
} from './offline'
import { installMode, promptInstall, usePwa, type InstallMode, type SwState } from './pwa'
import ToolHeader from './ToolHeader'
import { HEADERS } from '../pages/headers'
import './offline.css'

/**
 * 오프라인·설치 화면. 도구가 아니라 앱 자체의 설정이라 registry 가 아니라 '/offline' 주소로 따로 연다.
 * 위에서부터 설치 → 오프라인 순서다 — 상단바의 "앱 설치"(iOS)가 이 화면으로 오므로 안내가 첫 화면에 보여야 한다.
 */
export default function OfflinePage() {
  const pwa = usePwa()
  const mode = installMode(pwa)

  return (
    <div className="offline-page">
      <ToolHeader {...HEADERS.offline} />

      <div className="offline-sections">
        <section className="panel" aria-labelledby="offline-install-title">
          <div className="panel-head">
            <h2 id="offline-install-title">설치</h2>
            {mode === 'installed' && <span className="badge high">설치됨</span>}
          </div>
          <Install mode={mode} />
        </section>

        <section className="panel" aria-labelledby="offline-store-title">
          <div className="panel-head">
            <h2 id="offline-store-title">오프라인</h2>
          </div>
          <ShellStatus sw={pwa.sw} />
          <Packs sw={pwa.sw} />
        </section>
      </div>
    </div>
  )
}

function Install({ mode }: { mode: InstallMode }) {
  if (mode === 'installed')
    return <p className="offline-text">이 기기에 설치돼 있습니다. 홈 화면이나 앱 목록에서 {APP_NAME} 를 열 수 있습니다.</p>

  if (mode === 'prompt')
    return (
      <>
        <button className="primary offline-install" onClick={() => void promptInstall()}>
          앱 설치
        </button>
        <p className="hint">
          설치하면 주소창 없이 앱처럼 열리고 홈 화면·작업 표시줄에 아이콘이 생깁니다. 설치해도 서버로 보내는 것은 없습니다.
        </p>
      </>
    )

  if (mode === 'ios')
    return (
      <div className="ios-guide" aria-label="iPhone·iPad 에서 홈 화면에 추가하는 방법">
        <ol className="ios-steps">
          <li>
            Safari 화면 아래(iPad 는 위)의 <strong>공유</strong> 버튼
            <span className="ios-share" aria-hidden>
              {ShareIcon}
            </span>
            을 누릅니다.
          </li>
          <li>
            목록을 내려 <strong>홈 화면에 추가</strong>를 누릅니다.
          </li>
          <li>
            오른쪽 위 <strong>추가</strong>를 누르면 홈 화면에 {APP_NAME} 아이콘이 생깁니다.
          </li>
        </ol>
        <p className="hint">
          iPhone·iPad 는 웹에서 설치 창을 띄울 수 없어 공유 메뉴로 추가합니다. 다른 브라우저에서 메뉴가 보이지 않으면 Safari
          로 열어 주세요.
        </p>
      </div>
    )

  return (
    <p className="offline-text">
      이 브라우저에서는 설치 버튼을 띄울 수 없습니다. Chrome·Edge·삼성 인터넷이라면 주소창이나 메뉴의 <strong>앱 설치</strong>
      (또는 <strong>홈 화면에 추가</strong>)로 설치할 수 있습니다. 설치하지 않아도 아래 오프라인 저장은 됩니다.
    </p>
  )
}

// 도구가 하나도 없을 때는 "가벼운 도구"를 말하지 않는다
const SAVED = tools.length > 0 ? '앱 화면과 가벼운 도구' : '앱 화면'
const [TOPIC, OBJECT] = tools.length > 0 ? ['는', '를'] : ['은', '을']

const SHELL_TEXT: Record<SwState, { tone: 'ok' | 'busy' | 'bad' | 'off'; text: string }> = {
  ready: { tone: 'ok', text: `${SAVED}${TOPIC} 자동으로 저장돼 있어, 인터넷이 끊겨도 열립니다.` },
  installing: { tone: 'busy', text: `${SAVED}${OBJECT} 저장하는 중입니다…` },
  failed: { tone: 'bad', text: '앱 화면을 저장하지 못했습니다. 새로고침하면 다시 시도합니다.' },
  off: { tone: 'off', text: '이 환경에서는 오프라인 저장을 쓸 수 없습니다(개발 서버이거나 브라우저가 지원하지 않음).' },
}

function ShellStatus({ sw }: { sw: SwState }) {
  const { tone, text } = SHELL_TEXT[sw]
  return (
    <p className="shell-status" data-tone={tone} data-sw={sw}>
      <span className="shell-status-dot" aria-hidden />
      {text}
    </p>
  )
}

/** 도구 한 줄에 붙는 짧은 설명. 그 도구가 왜 그 파일까지 받는지 알 수 없는 경우만 적는다 */
const PACK_NOTE: Record<string, string> = {}

const STATUS_TEXT: Record<Exclude<PackStatus, 'loading'>, string> = {
  none: '받지 않음',
  partial: '덜 받음',
  stored: '저장됨',
}

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

/**
 * 무거운 라이브러리를 쓰는 도구를 골라 받는 목록. 크기는 "지금 받으면 더 받을 양"과 "전체"를 함께 보여 준다 —
 * PDF 합치기를 받아 두면 사진 → PDF 는 pdf-lib 를 다시 받지 않으므로 더 받을 양이 줄어든다.
 */
function Packs({ sw }: { sw: SwState }) {
  const offline = useOffline()
  const online = useOnline()
  useEffect(() => {
    void init()
  }, [])

  // 도구가 하나도 없으면 받을 것도 말할 것도 없다
  if (tools.length === 0) return null
  if (offline.phase === 'loading') return <p className="hint">오프라인용 목록을 읽는 중…</p>
  if (offline.phase === 'unavailable' || !offline.manifest)
    return <p className="hint">이 환경에서는 도구를 오프라인용으로 받을 수 없습니다.</p>

  const manifest = offline.manifest
  const packIds = tools.filter((t) => t.id in manifest.tools).map((t) => t.id)
  const light = tools.filter((t) => !(t.id in manifest.tools))
  const allSelected = packIds.every((id) => offline.selected.includes(id))
  const allMissing = addedBytes(manifest, packIds, offline.stored)
  const allBytes = bytesOf(manifest, Object.keys(manifest.files))
  const storedBytes = bytesOf(manifest, offline.stored)
  const nothing = offline.selected.length === 0 && offline.stored.size === 0
  const lightList = sw === 'ready' && light.length > 0 && (
    <p className="hint light-tools">자동 저장된 도구: {light.map((t) => t.name).join(' · ')}</p>
  )

  // 무거운 파일을 쓰는 도구가 없으면 "받기" 영역 자체를 두지 않는다(빈 목록과 "0 MB 받기" 버튼이 남는다)
  if (packIds.length === 0) return <div className="packs">{lightList}</div>

  return (
    <div className="packs">
      {lightList}

      <div className="packs-head">
        <h3>오프라인용으로 받기</h3>
        <p className="hint">
          아래 도구는 큰 라이브러리를 써서 미리 받아 두어야 인터넷 없이 열립니다. 받은 파일은 이 브라우저 안에만 저장됩니다.
        </p>
      </div>

      {offline.error && (
        <div className="banner error" role="alert">
          {offline.error}
          <button className="dismiss" onClick={dismissError}>
            닫기
          </button>
        </div>
      )}

      <ul className="pack-list">
        {packIds.map((id) => (
          <PackRow key={id} id={id} offline={offline} online={online} />
        ))}
      </ul>

      <div className="packs-actions">
        <button
          className="primary"
          disabled={!online || (allSelected && allMissing === 0)}
          onClick={() => void downloadAll()}
        >
          {allMissing === allBytes ? `모두 받기 (총 ${formatMB(allBytes)})` : `모두 받기 (${formatMB(allMissing)} 더)`}
        </button>
        <button className="danger" disabled={nothing} onClick={() => void removeAll()}>
          모두 지우기
        </button>
        <span className="count packs-total">저장된 용량 {formatMB(storedBytes)}</span>
      </div>
      <p className="hint">
        {online
          ? '함께 쓰는 라이브러리는 한 번만 받고, 지울 때도 다른 도구가 쓰는 파일은 남깁니다. 새 버전이 나오면 앱을 열 때 바뀐 파일만 다시 받습니다.'
          : '지금은 오프라인이라 받을 수 없습니다. 인터넷에 연결되면 받을 수 있습니다.'}
      </p>
    </div>
  )
}

function PackRow({ id, offline, online }: { id: string; offline: OfflineState; online: boolean }) {
  const tool = tools.find((t) => t.id === id)!
  const view = packView(offline.manifest!, id, offline)
  const label = view.status === 'loading' ? `받는 중 ${view.percent}%` : STATUS_TEXT[view.status]
  const note = PACK_NOTE[id]

  return (
    <li className="pack-row" data-tool={id} data-status={view.status} data-add-bytes={view.addBytes} data-full-bytes={view.fullBytes}>
      <span className="pack-icon">{tool.icon}</span>
      <div className="pack-meta">
        <strong className="pack-name">{tool.name}</strong>
        <span className="pack-size">
          {view.status === 'none' || view.status === 'partial'
            ? `추가 ${formatMB(view.addBytes)} · 전체 ${formatMB(view.fullBytes)}`
            : `전체 ${formatMB(view.fullBytes)}`}
          {note && ` · ${note}`}
        </span>
      </div>
      <span className="pack-status" data-status={view.status}>
        {label}
        {view.status === 'loading' && (
          <span className="pack-bar" aria-hidden>
            <span style={{ width: `${view.percent}%` }} />
          </span>
        )}
      </span>
      <div className="pack-actions">
        {view.status === 'none' && (
          <button disabled={!online} onClick={() => void download([id])} aria-label={`${tool.name} 받기`}>
            받기
          </button>
        )}
        {view.status === 'partial' && (
          <button disabled={!online} onClick={() => void download([id])} aria-label={`${tool.name} 다시 받기`}>
            다시 받기
          </button>
        )}
        {view.status === 'loading' && (
          <button onClick={() => void remove([id])} aria-label={`${tool.name} 받기 취소`}>
            취소
          </button>
        )}
        {(view.status === 'stored' || view.status === 'partial') && (
          <button className="danger" onClick={() => void remove([id])} aria-label={`${tool.name} 지우기`}>
            지우기
          </button>
        )}
      </div>
    </li>
  )
}

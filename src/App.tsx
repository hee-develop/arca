import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { APP_NAME, COPYRIGHT } from './config'
import ErrorBoundary from './shell/ErrorBoundary'
import Home from './shell/Home'
import { OfflineIcon } from './shell/icons'
import InstallButton from './shell/InstallButton'
import Logo from './shell/Logo'
import Sidebar from './shell/Sidebar'
import ToolNotices from './shell/ToolNotices'
import UpdateBanner from './shell/UpdateBanner'
import { ToolActiveContext } from './shell/toolActive'
import Guide from './shell/Guide'
import { setPageMeta } from './shell/pageMeta'
import { usePath, useRoute } from './shell/useRoute'
import { NOT_FOUND, pageOf, toolPath } from './pages/meta'
import { useTheme, type ThemeMode } from './shell/useTheme'
import { findTool, tools } from './tools/registry'

const THEME_LABEL: Record<ThemeMode, string> = {
  system: '시스템',
  light: '라이트',
  dark: '다크',
}

const THEME_ICON: Record<ThemeMode, ReactNode> = {
  system: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M8 21h8" />
    </svg>
  ),
  light: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5Z" />
    </svg>
  ),
}

const NEXT: Record<ThemeMode, ThemeMode> = { system: 'light', light: 'dark', dark: 'system' }

// 오프라인·설치 화면은 가끔 여는 곳이라 껍데기에 묶지 않는다. 가벼운 청크라 서비스 워커가 미리 저장해 오프라인에서도 열린다
const OfflinePage = lazy(() => import('./shell/OfflinePage'))

export default function App() {
  const route = useRoute()
  const path = usePath()
  useEffect(() => setPageMeta(path), [path])
  const pagePath = pageOf(path)?.path ?? path
  const { mode, cycle } = useTheme()
  const tool = route.name === 'tool' ? findTool(route.id) : undefined

  // 한 번 연 keepAlive 도구. 열기 전에는 마운트하지 않으므로 그 도구의 청크도 받지 않는다 — lazy 가 그대로 유지된다.
  // 단, 처음 그릴 때 도구가 "뒤에서 띄워야 할 저장된 일" 이 있다고 하면(restore) 숨겨서 미리 연다. 다른 도구에 있다가
  // 새로고침하거나 브라우저가 탭을 복원해도, 돌던 타이머가 끝날 때 알람이 울리게 하려는 것이다
  const [opened, setOpened] = useState<ReadonlySet<string>>(
    () => new Set(tools.filter((t) => t.keepAlive && t.restore?.()).map((t) => t.id)),
  )
  if (tool?.keepAlive && !opened.has(tool.id)) setOpened(new Set(opened).add(tool.id))
  const kept = tools.filter((t) => t.keepAlive && (opened.has(t.id) || t.id === tool?.id))

  return (
    <div className="app">
      <header className="appbar">
        <a className="brand" href="/">
          <Logo />
          <span className="brand-name">{APP_NAME}</span>
        </a>

        <div className="appbar-actions">
          <InstallButton />
          <a
            className={`appbar-link${route.name === 'offline' ? ' active' : ''}`}
            href="/offline"
            title="오프라인·설치"
            aria-label="오프라인·설치"
            aria-current={route.name === 'offline' ? 'page' : undefined}
          >
            {OfflineIcon}
            <span className="appbar-link-label">오프라인·설치</span>
          </a>
          <button
            className="theme-toggle ghost"
            onClick={cycle}
            title={`테마: ${THEME_LABEL[mode]} (누르면 ${THEME_LABEL[NEXT[mode]]})`}
            aria-label={`테마 ${THEME_LABEL[mode]}, 누르면 ${THEME_LABEL[NEXT[mode]]}`}
          >
            {THEME_ICON[mode]}
            <span className="theme-label">{THEME_LABEL[mode]}</span>
          </button>
        </div>
      </header>
      <UpdateBanner />

      <div className="shell">
        <Sidebar route={route} />
        <main className="content">
          {route.name === 'home' && <Home />}
          {route.name === 'offline' && (
            <ErrorBoundary>
              <Suspense fallback={<div className="empty">불러오는 중…</div>}>
                <OfflinePage />
              </Suspense>
            </ErrorBoundary>
          )}
          {(route.name === 'notfound' || (route.name === 'tool' && !tool)) && (
            <div className="not-found">
              <header className="tool-header">
                <div>
                  <h1>{NOT_FOUND.heading}</h1>
                  <p>
                    <a href="/">{NOT_FOUND.link}</a>
                  </p>
                </div>
              </header>
            </div>
          )}
          {tool && !tool.keepAlive && (
            // 도구를 옮기면 이전 오류 상태가 남지 않도록 key 로 경계를 새로 만든다
            <ErrorBoundary key={tool.id} toolId={tool.id}>
              <Suspense fallback={<div className="empty">도구를 불러오는 중…</div>}>
                <tool.Component />
                <Guide path={pagePath} />
              </Suspense>
            </ErrorBoundary>
          )}
          {/*
            keepAlive 도구는 항상 같은 자리·같은 key 로 그리고, 활성이 아닐 때 hidden 으로만 숨긴다.
            활성 여부로 위치나 key 가 바뀌면 다시 마운트되어 도구 안의 상태·Worker·오디오가 끊긴다.
          */}
          {kept.map((t) => (
            <div key={t.id} className="tool-slot" hidden={t.id !== tool?.id}>
              <ToolActiveContext.Provider value={t.id === tool?.id}>
                <ErrorBoundary toolId={t.id}>
                  <Suspense fallback={<div className="empty">도구를 불러오는 중…</div>}>
                    <t.Component />
                    <Guide path={t.id === tool?.id ? pagePath : toolPath(t.id)} />
                  </Suspense>
                </ErrorBoundary>
              </ToolActiveContext.Provider>
            </div>
          ))}
        </main>
      </div>

      <footer className="app-footer">{COPYRIGHT}</footer>

      <ToolNotices activeId={tool?.id ?? null} />
    </div>
  )
}

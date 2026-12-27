import { Fragment } from 'react'
import { toolsByGroup } from '../tools/registry'
import { useAllToolStatus } from './toolStatus'
import { toolPath, type Route } from '../pages/meta'

type Props = { route: Route }

export default function Sidebar({ route }: Props) {
  const statuses = useAllToolStatus()
  return (
    <nav className="sidebar" aria-label="도구 목록">
      <a className={`nav-item nav-home${route.name === 'home' ? ' active' : ''}`} href="/">
        <span className="nav-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M4 11 12 4l8 7" />
            <path d="M6 10v10h12V10" />
          </svg>
        </span>
        <span className="nav-label">홈</span>
      </a>

      {/*
        그룹 머리글과 도구 링크는 모두 nav 의 직계 자식이다(그룹을 요소로 감싸지 않는다). 좁은 화면에서는 머리글을 숨기고
        .nav-item 만 가로 flex 의 자식으로 남아 order 로 배지 도구를 앞으로 끌어올 수 있다
      */}
      {toolsByGroup().map(({ group, tools }) => (
        <Fragment key={group.id}>
          <div className="nav-group">{group.name}</div>
          {tools.map((t) => {
            const status = statuses[t.id]
            return (
              <a
                key={t.id}
                className={`nav-item${route.name === 'tool' && route.id === t.id ? ' active' : ''}`}
                href={toolPath(t.id)}
                title={t.summary}
                // 좁은 화면의 가로 칩 줄에서 배지가 붙은 도구를 앞으로 끌어오는 데 쓴다
                data-badged={status?.badge ? '' : undefined}
              >
                <span className="nav-icon">{t.icon}</span>
                <span className="nav-label">{t.name}</span>
                {status?.badge && (
                  <span className="nav-badge" role="img" aria-label={status.label ?? status.badge} data-tone={status.tone ?? 'normal'}>
                    {status.badge}
                  </span>
                )}
              </a>
            )
          })}
        </Fragment>
      ))}
    </nav>
  )
}

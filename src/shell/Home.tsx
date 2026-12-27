import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { APP_NAME } from '../config'
import { GROUP_NAME, TOOL_GROUPS, toolPath, type ToolGroupId } from '../pages/meta'
import { tools, toolsByGroup, type Tool } from '../tools/registry'
import { filterTools, loadPinned, savePinned, togglePinned } from './homeState'
import { useAllToolStatus } from './toolStatus'

export default function Home() {
  const [category, setCategory] = useState<ToolGroupId | 'all'>('all')
  const [query, setQuery] = useState('')
  const [pinned, setPinned] = useState<string[]>(loadPinned)
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const tabsRef = useRef<HTMLElement>(null)
  const statuses = useAllToolStatus()

  const activeGroups = useMemo(() => toolsByGroup().map((g) => g.group), [])

  const filtered = useMemo(
    () => filterTools(tools, category, query, GROUP_NAME),
    [category, query],
  )

  const pinnedTools = useMemo(() => {
    const byId = new Map(filtered.map((t) => [t.id, t]))
    return pinned.map((id) => byId.get(id)).filter((t): t is Tool => Boolean(t))
  }, [filtered, pinned])

  const groupedFiltered = useMemo(
    () =>
      TOOL_GROUPS.map((group) => ({
        group,
        tools: filtered.filter((t) => t.group === group.id),
      })).filter((g) => g.tools.length > 0),
    [filtered],
  )

  useLayoutEffect(() => {
    const update = () => {
      const nav = tabsRef.current
      if (!nav) return
      const active = nav.querySelector<HTMLButtonElement>('.cat-tab.active')
      if (!active) return
      setIndicator({ left: active.offsetLeft, width: active.offsetWidth })
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [category, activeGroups.length])

  useEffect(() => {
    if (tools.length === 0) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return
      e.preventDefault()
      searchRef.current?.focus()
      searchRef.current?.select()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleTogglePin = (id: string) => {
    setPinned((prev) => {
      const next = togglePinned(prev, id)
      savePinned(next)
      return next
    })
  }

  const resetFilters = () => {
    setCategory('all')
    setQuery('')
  }

  const renderPinnedCard = (t: Tool) => (
    <div key={t.id} className="pinned-card" data-group={t.group}>
      <a className="pinned-card-link" href={toolPath(t.id)} title={t.summary}>
        <span className="pinned-card-title">{t.name}</span>
        <span className="row-icon" aria-hidden>
          {t.icon}
        </span>
      </a>
      <button
        type="button"
        className="pin-btn pinned"
        onClick={() => handleTogglePin(t.id)}
        title="고정 해제"
        aria-label={`${t.name} 고정 해제`}
        aria-pressed
      >
        ★
      </button>
    </div>
  )

  const renderRow = (t: Tool) => {
    const isPinned = pinned.includes(t.id)
    const status = statuses[t.id]
    return (
      <div key={t.id} className="index-row" data-group={t.group}>
        <a className="index-row-link" href={toolPath(t.id)} title={t.summary}>
          <div className="row-info">
            <div className="row-top">
              <h3 className="row-title">{t.name}</h3>
              <span className="row-icon" aria-hidden>
                {t.icon}
              </span>
            </div>
            <p className="row-desc">{t.summary}</p>
          </div>
          {status?.badge && (
            <span className="row-badge" role="img" aria-label={status.label ?? status.badge} data-tone={status.tone ?? 'normal'}>
              {status.badge}
            </span>
          )}
        </a>
        <div className="index-row-right">
          <button
            type="button"
            className={`pin-btn${isPinned ? ' pinned' : ''}`}
            onClick={() => handleTogglePin(t.id)}
            title={isPinned ? '고정 해제' : '상단에 고정'}
            aria-label={`${t.name} ${isPinned ? '고정 해제' : '상단에 고정'}`}
            aria-pressed={isPinned}
          >
            {isPinned ? '★' : '☆'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="home">
      <h1 className="sr-only">{APP_NAME}</h1>

      {tools.length > 0 && (
        <div className="home-controls">
          <div className="home-controls-inner">
            <nav ref={tabsRef} className="cat-tabs" aria-label="도구 카테고리">
              <button
                type="button"
                className={`cat-tab${category === 'all' ? ' active' : ''}`}
                onClick={() => setCategory('all')}
              >
                전체
              </button>
              {activeGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`cat-tab${category === g.id ? ' active' : ''}`}
                  onClick={() => setCategory(g.id)}
                >
                  {g.name}
                </button>
              ))}
              {indicator && (
                <span
                  className="cat-tab-indicator"
                  aria-hidden
                  style={{
                    transform: `translateX(${indicator.left}px) scaleX(${indicator.width})`,
                  }}
                />
              )}
            </nav>

            <div className="home-search">
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="도구 검색..."
                aria-label="도구 검색"
              />
              {query && (
                <button
                  type="button"
                  className="home-search-clear ghost"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  aria-label="검색어 지우기"
                >
                  ✕
                </button>
              )}
              <span className="home-search-kbd" aria-hidden>
                /
              </span>
            </div>
          </div>
        </div>
      )}

      {tools.length > 0 && (
        <div className="home-body">
          <div className="home-body-inner">
            {pinnedTools.length > 0 && (
              <section className="home-section" aria-labelledby="home-pinned-heading">
                <div className="home-section-head">
                  <h2 id="home-pinned-heading" className="home-section-title">
                    <span className="home-section-dot" aria-hidden />
                    고정된 도구
                  </h2>
                </div>
                <div className="pinned-grid">{pinnedTools.map(renderPinnedCard)}</div>
              </section>
            )}

            {groupedFiltered.length > 0 ? (
              groupedFiltered.map(({ group, tools: groupTools }) => (
                <section
                  key={group.id}
                  className="home-section"
                  aria-labelledby={`home-group-${group.id}`}
                >
                  <div className="home-section-head">
                    <h2 id={`home-group-${group.id}`} className="home-section-title">
                      {group.name}
                    </h2>
                  </div>
                  <div className="index-list">{groupTools.map(renderRow)}</div>
                </section>
              ))
            ) : (
              <div className="empty">
                <div>검색 조건과 일치하는 도구가 없습니다.</div>
                <button type="button" className="home-empty-action" onClick={resetFilters}>
                  필터 초기화
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

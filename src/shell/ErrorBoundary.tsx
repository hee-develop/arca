import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  /** 도구를 감쌀 때 그 도구 id. 오프라인에서 실패했을 때 "받아 두지 않은 도구"인지 알아보는 데 쓴다 */
  toolId?: string
}
type State = { error: Error | null; packMissing: boolean }

/**
 * 도구를 lazy 로 나눠 받기 때문에, 네트워크가 끊기면 청크 로드가 실패해 화면이 빈 채로 남는다.
 * 실패한 lazy import 는 거부된 프로미스가 캐시돼 다시 그려도 똑같이 실패하므로,
 * 복구 수단은 새로고침뿐이다.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, packMissing: false }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('도구를 여는 중 오류', error, info.componentStack)
    // 오프라인에서 PDF 합치기처럼 무거운 라이브러리를 쓰는 도구가 실패했다면, 대개 오프라인용으로 받아 두지 않아서다.
    // 그때는 "연결을 확인하라"보다 "받아 두면 된다"가 맞는 안내다. 확인 모듈도 미리 저장된 가벼운 청크라 오프라인에서 열린다
    const { toolId } = this.props
    if (!toolId || navigator.onLine) return
    import('./offline')
      .then((m) => m.isPackMissing(toolId))
      .then((packMissing) => packMissing && this.setState({ packMissing }))
      .catch(() => {})
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    const offline = typeof navigator !== 'undefined' && !navigator.onLine
    if (offline && this.state.packMissing)
      return (
        <div className="crash">
          <h2>오프라인에서는 열 수 없는 도구입니다</h2>
          <p>
            이 도구는 오프라인용으로 받아 두지 않았습니다. 큰 라이브러리를 쓰는 도구라 인터넷에 연결된 뒤 새로고침하면
            열리고, 다음을 위해 오프라인·설치 화면에서 미리 받아 둘 수 있습니다.
          </p>
          <div className="crash-actions">
            <a className="crash-link" href="/offline">
              오프라인·설치로 가기
            </a>
            <button onClick={() => location.reload()}>새로고침</button>
            <a className="crash-home" href="/">
              홈으로
            </a>
          </div>
        </div>
      )

    return (
      <div className="crash">
        <h2>도구를 열지 못했습니다</h2>
        <p>
          {offline
            ? '네트워크가 끊겨 도구를 내려받지 못했습니다. 연결을 확인한 뒤 새로고침해 주세요.'
            : '예상하지 못한 오류가 났습니다. 새로고침하면 대개 해결됩니다.'}
        </p>
        <pre>{error.message}</pre>
        <div className="crash-actions">
          <button className="primary" onClick={() => location.reload()}>
            새로고침
          </button>
          <a className="crash-home" href="/">
            홈으로
          </a>
        </div>
      </div>
    )
  }
}

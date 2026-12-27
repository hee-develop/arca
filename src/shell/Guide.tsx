import { Component, lazy, Suspense, type ReactNode } from 'react'

const PageGuide = lazy(() => import('./PageGuide'))

/** 설명 글은 덤이다 — 받지 못해도 도구 화면은 그대로 둔다 */
class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export default function Guide({ path }: { path: string }) {
  return (
    <Quiet>
      <Suspense fallback={null}>
        <PageGuide path={path} />
      </Suspense>
    </Quiet>
  )
}

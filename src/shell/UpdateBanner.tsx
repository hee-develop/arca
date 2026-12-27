import { applyUpdate, usePwa } from './pwa'

/**
 * 새 버전이 받아져 기다리는 동안 상단바 아래에 띄우는 한 줄. 화면을 막지 않고 스스로 새로고침하지도 않는다 —
 * 도구에 쓰던 글이나 올려 둔 파일이 있을 수 있어서, 넘어갈 때는 사용자가 고른다.
 */
export default function UpdateBanner() {
  const { updateReady } = usePwa()
  if (!updateReady) return null
  return (
    <div className="update-bar" role="status">
      <span>새 버전이 있습니다</span>
      <span aria-hidden>·</span>
      <button className="update-bar-action" onClick={applyUpdate}>
        새로고침
      </button>
    </div>
  )
}

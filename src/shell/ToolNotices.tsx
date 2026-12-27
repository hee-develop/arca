import { toolPath } from '../pages/meta'
import { findTool } from '../tools/registry'
import { useAllToolStatus } from './toolStatus'

/**
 * 보이지 않는 도구가 알리고 싶은 것을 화면 아래에 띄운다(예: 다른 도구를 쓰는 중에 타이머가 끝남).
 * 그 도구가 지금 활성이면 이미 화면에 보이므로 띄우지 않는다.
 */
export default function ToolNotices({ activeId }: { activeId: string | null }) {
  const statuses = useAllToolStatus()
  const items = Object.entries(statuses).filter(([id, s]) => s.notice && id !== activeId && findTool(id))
  if (items.length === 0) return null

  return (
    <div className="tool-toasts">
      {items.map(([id, s]) => (
        <div key={id} className="tool-toast" role="alert" data-tone={s.tone ?? 'normal'}>
          <span className="tool-toast-message">{s.notice!.message}</span>
          <div className="tool-toast-actions">
            {s.notice!.onAck && <button onClick={s.notice!.onAck}>확인</button>}
            <a className="tool-toast-go" href={toolPath(id)}>
              보러 가기
            </a>
          </div>
        </div>
      ))}
    </div>
  )
}

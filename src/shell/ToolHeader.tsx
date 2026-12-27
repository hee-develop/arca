import type { ReactNode } from 'react'

type Props = { title: string; description?: string; actions?: ReactNode }

/** 도구 화면 맨 위의 제목 + 도구 전용 액션 영역 */
export default function ToolHeader({ title, description, actions }: Props) {
  return (
    <header className="tool-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="tool-actions">{actions}</div>}
    </header>
  )
}

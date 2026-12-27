import { load, store } from '../shared/storage'
import type { ToolGroupId } from '../pages/meta'

const PIN_KEY = 'arca.pinned'

export type IndexableTool = {
  id: string
  group: ToolGroupId
  name: string
  summary: string
}

/** 고정된 도구 id 목록을 읽는다. 저장소가 깨져 있거나 비어 있으면 빈 배열 */
export function loadPinned(): string[] {
  const raw = load(PIN_KEY)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

export function savePinned(ids: readonly string[]) {
  store(PIN_KEY, ids.length > 0 ? JSON.stringify(ids) : null)
}

/** 이미 고정돼 있으면 빼고, 없으면 뒤에 붙여 고정한 순서를 유지한다 */
export function togglePinned(pinned: readonly string[], id: string): string[] {
  return pinned.includes(id) ? pinned.filter((x) => x !== id) : [...pinned, id]
}

/** 카테고리와 검색어로 도구 목록을 거른다 */
export function filterTools<T extends IndexableTool>(
  items: readonly T[],
  category: ToolGroupId | 'all',
  query: string,
  groupNames: Readonly<Record<string, string>>,
): T[] {
  const q = query.trim().toLowerCase()
  return items.filter((t) => {
    if (category !== 'all' && t.group !== category) return false
    if (!q) return true
    const groupName = groupNames[t.group] ?? ''
    return (
      t.name.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q) ||
      groupName.toLowerCase().includes(q)
    )
  })
}

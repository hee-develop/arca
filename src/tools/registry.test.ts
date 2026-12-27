import { describe, expect, it } from 'vitest'
import { TOOL_GROUPS, tools } from './registry'

// registry 는 lazy(() => import(...)) 와 JSX 아이콘만 만들 뿐 실행 시점에 DOM 을 건드리지 않아 node 환경에서 불러와진다
describe('도구 그룹', () => {
  const groupIds = TOOL_GROUPS.map((g) => g.id)

  it('모든 도구의 group 이 TOOL_GROUPS 에 있다', () => {
    for (const t of tools) expect(groupIds, t.id).toContain(t.group)
  })

  it('도구가 그룹별로 붙어 있고 그룹 순서는 TOOL_GROUPS 를 따른다', () => {
    // 연속한 같은 그룹을 하나로 줄이면, 도구가 있는 그룹을 TOOL_GROUPS 순서로 늘어놓은 것과 같아야 한다(떨어져 있으면 그룹이 두 번 나온다)
    const runs = tools.map((t) => t.group).filter((g, i, all) => i === 0 || g !== all[i - 1])
    expect(runs).toEqual(groupIds.filter((id) => tools.some((t) => t.group === id)))
  })

  it('도구 id 는 중복되지 않는다', () => {
    const ids = tools.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

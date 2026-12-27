import { type ComponentType, type ReactNode } from 'react'
import { TOOL_GROUPS, type ToolGroupId } from '../pages/meta'

export { TOOL_GROUPS, type ToolGroupId }

export type Tool = {
  id: string
  /** 사이드바·홈에서 묶이는 그룹. `TOOL_GROUPS` 의 id 중 하나 */
  group: ToolGroupId
  name: string
  summary: string
  icon: ReactNode
  Component: ComponentType
  /**
   * true 면 한 번 연 뒤 다른 도구로 옮겨도 언마운트하지 않고 숨겨서 살려 둔다(껍데기 App.tsx 가 `hidden` 으로 숨김).
   * 타이머처럼 "화면을 떠나도 계속 돌아야 하는" 도구만 쓴다. 기본이 꺼져 있는 이유: 숨은 도구도 메모리와 CPU 를
   * 계속 쓰고, window·document 에 건 이벤트(키 단축키 등)를 계속 붙들고 있어 보이지 않는 도구가 다른 도구의 입력을
   * 가로챌 수 있기 때문이다. 켜는 도구는 `useToolActive()` 로 지금 보이는지 확인해 그런 것들을 꺼야 한다.
   */
  keepAlive?: boolean
  /**
   * keepAlive 도구가 "열자마자 뒤에서 띄워야 할 저장된 일"이 있는지(예: 새로고침 전에 돌던 타이머). true 면 App 이 처음
   * 그릴 때 이 도구를 숨겨서 마운트한다 — 그러지 않으면 다른 도구에 있다가 새로고침했을 때 도구를 다시 열기 전까지
   * 알람이 울리지 않는다. 껍데기 청크에 들어가는 함수라서 아주 가벼워야 한다(도구 본체를 import 하지 말 것).
   * 저장된 게 없으면 false 를 돌려줘 청크를 받지 않게 한다.
   */
  restore?: () => boolean
}

/**
 * 새 도구는 이 배열에 한 줄 추가하면 사이드바·홈에 반영된다. 주소·제목은 pages/meta.ts 에도 함께 더한다(meta.test.ts 가 확인).
 * `group` 은 필수이고, 같은 그룹의 도구끼리 붙여서 적는다(화면 순서가 이 배열 순서를 따른다).
 *
 * 도구 폴더는 `src/tools/{id}/` 이고, Component 는 `lazy(() => import('./{id}/XxxTool'))` 처럼 불러온다.
 * 도구마다 쓰는 라이브러리가 다른데 정적으로 묶으면 한 도구만 쓰는 사람도 전부 내려받게 된다.
 * `icon` 은 24x24 viewBox 의 선 아이콘(stroke="currentColor", strokeWidth 1.6, aria-hidden) JSX 를 여기에 둔다.
 */
export const tools: Tool[] = []

/** 그룹 순서대로, 각 그룹에 속한 도구를 묶어 돌려준다. 도구가 없는 그룹은 뺀다 */
export const toolsByGroup = () =>
  TOOL_GROUPS.map((group) => ({ group, tools: tools.filter((t) => t.group === group.id) })).filter(
    (g) => g.tools.length > 0,
  )

export const findTool = (id: string) => tools.find((t) => t.id === id)

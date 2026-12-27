import { createContext, useContext } from 'react'

/**
 * "이 도구가 지금 화면에 보이는가". 껍데기(App)가 도구마다 내려준다.
 *
 * keepAlive 도구는 다른 도구로 옮겨도 언마운트되지 않고 숨어서 계속 돈다. 그러면 그 도구가 window·document 에 건
 * 이벤트(키 단축키 등)도 그대로 살아 있어서, 보이지 않는 도구가 지금 보는 다른 도구의 입력을 가로챌 수 있다.
 * keepAlive 도구는 이 값이 false 일 때 키 단축키·포커스 이동·스크롤 이동을 꺼야 한다.
 * 기본값이 true 라서 껍데기 밖(테스트 등)이나 일반 도구는 신경 쓰지 않아도 된다.
 */
export const ToolActiveContext = createContext(true)

export const useToolActive = () => useContext(ToolActiveContext)

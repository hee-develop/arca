/**
 * 화면 맨 위(ToolHeader)의 제목과 설명. 도구 화면과 빌드가 만드는 정적 HTML 이 같은 글을 쓰도록 한 곳에 둔다.
 * 껍데기가 import 하지 않는다 — 도구를 열 때 함께 받는다.
 */
import { APP_NAME, APP_TAGLINE } from '../config.ts'

/** 도구는 `'{id}': { title, description }` 을, 추가 탭은 `'{id}/{tab}'` 을 더한다 */
export const HEADERS = {
  about: { title: `${APP_NAME} 소개`, description: `${APP_TAGLINE}.` },
  offline: { title: '앱 설치', description: `${APP_NAME}를 앱처럼 설치하고, 인터넷이 없을 때도 쓸 수 있게 저장합니다. 파일은 여전히 기기 밖으로 나가지 않습니다.` },
}

export type HeaderId = keyof typeof HEADERS

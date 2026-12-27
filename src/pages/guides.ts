/**
 * 도구 결과 아래에 붙는 설명 글(사용법·자주 묻는 질문). 화면(shell/PageGuide)과 빌드의 정적 HTML 이 같은 원본을 쓴다.
 * 화면을 열 때 lazy 로 받는다. 사실은 README·코드에 있는 것만 적고, 시간이 지나면 바뀌는 요율·금액은 그 도구의 constants.ts 에서 끼워 넣는다.
 */
export type Guide = { usage: string[]; faq: { q: string; a: string }[] }

export const GUIDE_HEADINGS = { usage: '사용법', faq: '자주 묻는 질문' }

/** 키는 주소(`/tool/{id}`, `/tool/{id}/{tab}`). 사용법 2-3줄, 질문 2-4개 */
export const GUIDES: Record<string, Guide> = {}

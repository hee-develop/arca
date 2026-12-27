/**
 * localStorage 를 감싼다. 사생활 보호 모드처럼 저장소가 막힌 환경에서는 접근만 해도 예외가
 * 나므로, 저장이 안 되면 조용히 건너뛰고 도구는 그대로 돌게 한다.
 */

export function load(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

/** null 이면 지운다 */
export function store(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* 저장 못 해도 도구 동작에는 지장 없다 */
  }
}

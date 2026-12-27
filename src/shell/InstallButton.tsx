import { InstallIcon } from './icons'
import { installMode, promptInstall, usePwa } from './pwa'

/**
 * 상단바의 "앱 설치". 설치 창을 띄울 수 있으면(Chrome·Edge·안드로이드) 바로 띄우고, iPhone·iPad 면 공유 메뉴 안내가 있는
 * 오프라인·설치 화면으로 보낸다(iOS 는 코드로 설치 창을 띄울 수 없다). 설치돼 있거나 둘 다 아니면 숨긴다.
 */
export default function InstallButton() {
  const mode = installMode(usePwa())
  if (mode === 'prompt')
    return (
      <button className="install-btn primary" onClick={() => void promptInstall()} title="arca 를 앱으로 설치">
        {InstallIcon}
        <span>앱 설치</span>
      </button>
    )
  if (mode === 'ios')
    return (
      <a className="install-btn" href="/offline" title="홈 화면에 추가하는 방법">
        {InstallIcon}
        <span>앱 설치</span>
      </a>
    )
  return null
}

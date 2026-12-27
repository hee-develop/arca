import { APP_NAME, APP_PRIVACY, CONTACT_EMAIL } from '../config'
import { HEADERS } from '../pages/headers'
import ToolHeader from './ToolHeader'
import './about.css'

/**
 * 소개 화면(/about). 홈에서 덜어낸 서비스 설명·프라이버시 원칙·기능 제안 안내를 여기에 모은다.
 * 가끔 여는 화면이라 껍데기에 묶지 않고 lazy 로 불러온다(서비스 워커가 미리 저장해 오프라인에서도 열린다).
 */
export default function AboutPage() {
  return (
    <div className="about-page">
      <ToolHeader {...HEADERS.about} />

      <div className="about-body">
        <p className="about-intro">
          {APP_NAME}는 라틴어로 ‘궤·상자’를 뜻합니다. 로그인이나 별도 프로그램 설치 없이, 누구나 일상에서 자주 쓰는
          도구들을 한곳에 모아 두고 바로 꺼내 쓸 수 있도록 만들었습니다.
        </p>

        <ol className="about-list">
          <li className="about-item">
            <span className="about-num" aria-hidden>
              01
            </span>
            <div>
              <h2>{APP_PRIVACY}</h2>
              <p>
                모든 처리는 지금 보고 있는 브라우저 안에서만 실행됩니다. 사진·PDF·텍스트를 서버로 보내지 않으며,
                편의를 위한 설정이나 기록만 이 브라우저의 저장소(localStorage)에 남습니다.
              </p>
            </div>
          </li>

          <li className="about-item">
            <span className="about-num" aria-hidden>
              02
            </span>
            <div>
              <h2>인터넷이 끊겨도 열립니다</h2>
              <p>
                <a href="/offline">앱 설치</a> 화면에서 앱으로 설치하거나 필요한 도구를 미리 받아 두면, 인터넷이 연결되지
                않은 환경에서도 그대로 쓸 수 있습니다.
              </p>
            </div>
          </li>

          <li className="about-item">
            <span className="about-num" aria-hidden>
              03
            </span>
            <div>
              <h2>필요한 도구만 가볍게 불러옵니다</h2>
              <p>
                큰 라이브러리가 필요한 도구는 그 도구를 열 때만 내려받습니다. 쓰지 않는 기능 때문에 첫 화면이 느려지지
                않습니다.
              </p>
            </div>
          </li>

          <li className="about-item">
            <span className="about-num" aria-hidden>
              04
            </span>
            <div>
              <h2>더 필요한 기능이 있다면 제안해 주세요</h2>
              <p>
                일상에서 자주 쓰지만 마땅한 도구가 없던 기능이 있다면 편하게 알려 주세요.{' '}
                <a className="about-mail" href={`mailto:${CONTACT_EMAIL}`}>
                  {CONTACT_EMAIL}
                </a>
              </p>
            </div>
          </li>
        </ol>
      </div>
    </div>
  )
}

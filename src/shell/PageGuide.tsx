import { GUIDES, GUIDE_HEADINGS } from '../pages/guides'

/** 도구 결과 아래의 사용법·자주 묻는 질문. 빌드가 만드는 정적 HTML(build/pages.ts)과 같은 구조·같은 글이다 */
export default function PageGuide({ path }: { path: string }) {
  const guide = GUIDES[path]
  if (!guide) return null
  return (
    <section className="guide">
      <h2>{GUIDE_HEADINGS.usage}</h2>
      <ul>
        {guide.usage.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h2>{GUIDE_HEADINGS.faq}</h2>
      {guide.faq.map(({ q, a }) => (
        <div key={q}>
          <h3>{q}</h3>
          <p>{a}</p>
        </div>
      ))}
    </section>
  )
}

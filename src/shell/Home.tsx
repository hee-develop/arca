import { APP_NAME, APP_PRIVACY, APP_TAGLINE } from '../config'
import { HOME_EMPTY, HOME_NOTE, toolPath } from '../pages/meta'
import { toolsByGroup } from '../tools/registry'

export default function Home() {
  const groups = toolsByGroup()
  return (
    <div className="home">
      <header className="home-hero">
        <h1>{APP_NAME}</h1>
        <p className="home-tagline">{APP_TAGLINE}</p>
        <p className="home-privacy">{APP_PRIVACY}</p>
      </header>

      {groups.length === 0 && <p className="empty">{HOME_EMPTY}</p>}
      {groups.map(({ group, tools }) => (
        <section key={group.id} className="home-group" aria-labelledby={`home-group-${group.id}`}>
          <h2 id={`home-group-${group.id}`} className="home-group-title">
            {group.name}
          </h2>
          <div className="tool-grid">
            {tools.map((t) => (
              <a
                key={t.id}
                className="tool-card"
                data-group={group.id}
                href={toolPath(t.id)}
                title={t.summary}
              >
                <strong>{t.name}</strong>
                <span className="tool-card-icon">{t.icon}</span>
              </a>
            ))}
          </div>
        </section>
      ))}

      <p className="hint home-note">
        {HOME_NOTE.before}
        <a href="/offline">{HOME_NOTE.link}</a>
        {HOME_NOTE.after}
      </p>
    </div>
  )
}
